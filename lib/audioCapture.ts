// Browser Audio Capture, Voice Activity Detection (VAD) and Diagnostics
// Designed for CareCompanion AI hands-free reminder confirmations

export interface AudioDeviceDiagnostics {
  audioInputCount: number;
  devices: { deviceId: string; label: string; kind: string }[];
}

export interface AudioTrackDiagnostics {
  id: string;
  label: string;
  enabled: boolean;
  muted: boolean;
  readyState: string;
  settings?: MediaTrackSettings;
}

export interface VoiceCaptureCallbacks {
  onAmplitude?: (bars: number[], rawVolume: number) => void;
  onSpeechStart?: () => void;
  onSpeechEnd?: () => void;
  onComplete?: (blob: Blob, durationMs: number) => void;
  onError?: (err: Error) => void;
}

export const AUDIO_CONSTRAINTS: MediaStreamConstraints = {
  audio: {
    echoCancellation: true,
    noiseSuppression: true,
    autoGainControl: true,
  },
  video: false,
};

// Safe Development-only Diagnostic Logger
export function logVoiceDiagnostic(event: string, details?: Record<string, any>) {
  if (process.env.NODE_ENV !== "production") {
    const timestamp = new Date().toISOString().slice(11, 23);
    if (details) {
      console.log(`[CareCompanion Voice][${timestamp}] ${event}`, details);
    } else {
      console.log(`[CareCompanion Voice][${timestamp}] ${event}`);
    }
  }
}

// Supported MIME types prioritized for Groq Whisper compatibility
const PREFERRED_MIME_TYPES = [
  "audio/webm;codecs=opus",
  "audio/webm",
  "audio/mp4",
  "audio/ogg;codecs=opus",
  "audio/wav",
];

// Detect best supported MIME type
export function getSupportedAudioMimeType(): string {
  if (typeof window === "undefined" || typeof window.MediaRecorder === "undefined") {
    return "";
  }
  for (const mimeType of PREFERRED_MIME_TYPES) {
    if (MediaRecorder.isTypeSupported(mimeType)) {
      return mimeType;
    }
  }
  return "";
}

// Map application language to Whisper ISO-639-1 language code
export function getWhisperLanguageCode(language?: string): string | undefined {
  if (!language) return undefined;
  const normalized = language.trim().toLowerCase();

  // For mixed-language speech and code-switching (e.g. Hindi & English),
  // omit language so Whisper auto-detects without forcing incorrect transcription.
  if (normalized.includes("&") || normalized.includes("mixed") || normalized === "hinglish") {
    return undefined;
  }

  const map: Record<string, string> = {
    english: "en",
    hindi: "hi",
    tamil: "ta",
    telugu: "te",
    kannada: "kn",
    malayalam: "ml",
    marathi: "mr",
    bengali: "bn",
    spanish: "es",
    french: "fr",
  };

  return map[normalized] || undefined;
}

// Check microphone permission status via navigator.permissions
export async function checkMicrophonePermission(): Promise<"granted" | "denied" | "prompt" | "unsupported"> {
  if (typeof window === "undefined" || !navigator.permissions || !navigator.permissions.query) {
    return "unsupported";
  }
  try {
    const result = await navigator.permissions.query({ name: "microphone" as PermissionName });
    logVoiceDiagnostic("Microphone permission query", { state: result.state });
    return result.state;
  } catch (err: any) {
    logVoiceDiagnostic("Permission query unsupported or failed", { error: err?.message || err });
    return "unsupported";
  }
}

// Enumerate available microphone devices
export async function enumerateAudioInputDevices(): Promise<AudioDeviceDiagnostics> {
  if (typeof window === "undefined" || !navigator.mediaDevices || !navigator.mediaDevices.enumerateDevices) {
    return { audioInputCount: 0, devices: [] };
  }
  try {
    const devices = await navigator.mediaDevices.enumerateDevices();
    const audioInputs = devices
      .filter(d => d.kind === "audioinput")
      .map(d => ({
        deviceId: d.deviceId ? "available" : "default",
        label: d.label ? d.label.replace(/[0-9a-fA-F-]{10,}/g, "[redacted]") : "Microphone",
        kind: d.kind,
      }));

    logVoiceDiagnostic("Microphone devices enumerated", { count: audioInputs.length, devices: audioInputs });
    return { audioInputCount: audioInputs.length, devices: audioInputs };
  } catch (err: any) {
    logVoiceDiagnostic("Error enumerating audio devices", { error: err?.message || err });
    return { audioInputCount: 0, devices: [] };
  }
}

// Class to manage a single browser microphone capture session with real VAD and waveform
export class VoiceCaptureSession {
  private stream: MediaStream | null = null;
  private mediaRecorder: MediaRecorder | null = null;
  private audioContext: AudioContext | null = null;
  private analyser: AnalyserNode | null = null;
  private animFrameId: number | null = null;
  private chunks: BlobPart[] = [];
  private isCapturing = false;
  private speechDetected = false;
  private speechStartTime: number | null = null;
  private lastSpeechEnergyTime: number | null = null;
  private sessionStartTime: number = 0;
  private maxDurationTimer: NodeJS.Timeout | null = null;
  private callbacks: VoiceCaptureCallbacks = {};
  private selectedMimeType = "";

  // Thresholds
  private readonly SPEECH_ENERGY_THRESHOLD = 0.08; // Normalized energy to trigger speech start
  private readonly SILENCE_DURATION_MS = 1400; // Silence duration after speech to trigger auto-stop
  private readonly MIN_SPEECH_DURATION_MS = 400; // Min speech duration before silence can trigger stop
  private readonly MAX_RECORDING_DURATION_MS = 7000; // Safety cap: max 7s recording

  public async start(callbacks: VoiceCaptureCallbacks): Promise<void> {
    this.callbacks = callbacks;

    if (typeof window === "undefined" || !navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      const err = new Error("Browser does not support navigator.mediaDevices.getUserMedia");
      logVoiceDiagnostic("getUserMedia unsupported", { error: err.message });
      throw err;
    }

    if (typeof window.MediaRecorder === "undefined") {
      const err = new Error("Browser does not support MediaRecorder API");
      logVoiceDiagnostic("MediaRecorder unsupported", { error: err.message });
      throw err;
    }

    this.selectedMimeType = getSupportedAudioMimeType();
    logVoiceDiagnostic("Selected audio MIME type", { mimeType: this.selectedMimeType || "default" });

    // Request actual microphone stream with sensible audio constraints
    try {
      logVoiceDiagnostic("Requesting microphone stream via getUserMedia", { constraints: AUDIO_CONSTRAINTS });
      this.stream = await navigator.mediaDevices.getUserMedia(AUDIO_CONSTRAINTS);
    } catch (err: any) {
      logVoiceDiagnostic("getUserMedia permission denial or device failure", {
        name: err.name,
        message: err.message,
      });
      throw err;
    }

    // Inspect acquired audio tracks
    const audioTracks = this.stream.getAudioTracks();
    if (audioTracks.length === 0) {
      const err = new Error("No active audio tracks returned by microphone");
      logVoiceDiagnostic("Audio stream acquired without tracks", { count: 0 });
      this.cleanup();
      throw err;
    }

    const primaryTrack = audioTracks[0];
    const trackDiagnostics: AudioTrackDiagnostics = {
      id: primaryTrack.id,
      label: primaryTrack.label || "Microphone Audio Track",
      enabled: primaryTrack.enabled,
      muted: primaryTrack.muted,
      readyState: primaryTrack.readyState,
      settings: primaryTrack.getSettings ? primaryTrack.getSettings() : undefined,
    };
    logVoiceDiagnostic("Audio stream acquired successfully", { track: trackDiagnostics });

    // Set up single AudioContext and AnalyserNode using the SAME microphone stream for VAD & Waveform
    try {
      const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
      this.audioContext = new AudioContextClass();
      if (this.audioContext.state === "suspended") {
        await this.audioContext.resume();
      }
      const source = this.audioContext.createMediaStreamSource(this.stream);
      this.analyser = this.audioContext.createAnalyser();
      this.analyser.fftSize = 256;
      this.analyser.smoothingTimeConstant = 0.3;
      // Connect source only to analyser; do NOT connect to audioContext.destination (avoids audio feedback)
      source.connect(this.analyser);
    } catch (err: any) {
      logVoiceDiagnostic("AudioContext initialization warning", { error: err?.message || err });
    }

    // Set up MediaRecorder
    this.chunks = [];
    try {
      const recorderOptions = this.selectedMimeType ? { mimeType: this.selectedMimeType } : undefined;
      this.mediaRecorder = new MediaRecorder(this.stream, recorderOptions);
    } catch (err: any) {
      logVoiceDiagnostic("MediaRecorder instantiation fallback", { error: err?.message || err });
      this.mediaRecorder = new MediaRecorder(this.stream);
    }

    this.mediaRecorder.ondataavailable = (event: BlobEvent) => {
      if (event.data && event.data.size > 0) {
        this.chunks.push(event.data);
      }
    };

    this.mediaRecorder.onerror = (event: any) => {
      logVoiceDiagnostic("MediaRecorder runtime error", { error: event.error?.name || "RecorderError" });
      if (this.callbacks.onError) {
        this.callbacks.onError(new Error(event.error?.name || "MediaRecorder error"));
      }
    };

    this.isCapturing = true;
    this.speechDetected = false;
    this.speechStartTime = null;
    this.lastSpeechEnergyTime = null;
    this.sessionStartTime = Date.now();

    // Start recording with 200ms timeslices so chunks accumulate progressively
    this.mediaRecorder.start(200);
    logVoiceDiagnostic("MediaRecorder started recording", { mimeType: this.mediaRecorder.mimeType });

    // Start VAD and waveform animation loop
    this.startVADLoop();

    // Max duration safety timeout
    this.maxDurationTimer = setTimeout(() => {
      logVoiceDiagnostic("Max recording duration reached (7s), auto-stopping capture");
      this.stop();
    }, this.MAX_RECORDING_DURATION_MS);
  }

  // Real-time Voice Activity Detection and 6-bar amplitude calculation
  private startVADLoop() {
    if (!this.analyser || !this.isCapturing) return;

    const bufferLength = this.analyser.frequencyBinCount;
    const dataArray = new Uint8Array(bufferLength);

    const checkFrame = () => {
      if (!this.isCapturing || !this.analyser) return;

      this.analyser.getByteFrequencyData(dataArray);

      // 1. Calculate overall energy
      let totalEnergy = 0;
      for (let i = 0; i < bufferLength; i++) {
        totalEnergy += dataArray[i];
      }
      const avgEnergy = totalEnergy / bufferLength / 255; // Normalized 0.0 to 1.0

      // 2. Compute 6 distinct frequency bands for the 6 waveform bars
      const bandsCount = 6;
      const bandSize = Math.floor(bufferLength / bandsCount);
      const bars: number[] = [];

      for (let b = 0; b < bandsCount; b++) {
        let bandSum = 0;
        const start = b * bandSize;
        const end = start + bandSize;
        for (let j = start; j < end; j++) {
          bandSum += dataArray[j];
        }
        const bandAvg = bandSum / bandSize / 255;
        // Apply slight noise floor subtraction: below 0.05 is silence
        const normalizedBar = bandAvg > 0.04 ? Math.min(1.0, (bandAvg - 0.04) * 1.5) : 0;
        bars.push(normalizedBar);
      }

      if (this.callbacks.onAmplitude) {
        this.callbacks.onAmplitude(bars, avgEnergy);
      }

      const now = Date.now();

      // 3. VAD Speech Detection Logic
      if (avgEnergy >= this.SPEECH_ENERGY_THRESHOLD) {
        if (!this.speechDetected) {
          this.speechDetected = true;
          this.speechStartTime = now;
          logVoiceDiagnostic("VAD speech start detected", { energy: avgEnergy.toFixed(3) });
          if (this.callbacks.onSpeechStart) {
            this.callbacks.onSpeechStart();
          }
        }
        this.lastSpeechEnergyTime = now;
      } else {
        // Energy is below speech threshold
        if (this.speechDetected && this.speechStartTime) {
          const speechDuration = now - this.speechStartTime;
          const silenceDuration = this.lastSpeechEnergyTime ? now - this.lastSpeechEnergyTime : 0;

          // If speech was long enough and silence exceeded threshold -> user finished speaking!
          if (speechDuration >= this.MIN_SPEECH_DURATION_MS && silenceDuration >= this.SILENCE_DURATION_MS) {
            logVoiceDiagnostic("VAD speech end detected", {
              speechDurationMs: speechDuration,
              silenceDurationMs: silenceDuration,
            });
            if (this.callbacks.onSpeechEnd) {
              this.callbacks.onSpeechEnd();
            }
            // Auto stop capture
            this.stop();
            return;
          }
        }
      }

      this.animFrameId = requestAnimationFrame(checkFrame);
    };

    this.animFrameId = requestAnimationFrame(checkFrame);
  }

  // Stop recording and return captured Blob
  public async stop(): Promise<Blob | null> {
    if (!this.isCapturing) return null;
    this.isCapturing = false;

    if (this.maxDurationTimer) {
      clearTimeout(this.maxDurationTimer);
      this.maxDurationTimer = null;
    }

    if (this.animFrameId) {
      cancelAnimationFrame(this.animFrameId);
      this.animFrameId = null;
    }

    return new Promise<Blob | null>((resolve) => {
      if (!this.mediaRecorder || this.mediaRecorder.state === "inactive") {
        this.cleanup();
        resolve(null);
        return;
      }

      this.mediaRecorder.onstop = () => {
        const mimeType = this.selectedMimeType || this.mediaRecorder?.mimeType || "audio/webm";
        const blob = new Blob(this.chunks, { type: mimeType });
        const durationMs = Date.now() - this.sessionStartTime;

        logVoiceDiagnostic("MediaRecorder stopped", {
          chunkCount: this.chunks.length,
          blobSize: blob.size,
          mimeType: blob.type,
          durationMs,
        });

        // Clean up tracks and audio context immediately
        this.cleanup();

        // Validate recording: do not return empty or extremely small files
        if (blob.size < 500) {
          logVoiceDiagnostic("Captured audio rejected: file too small or empty", { size: blob.size });
          if (this.callbacks.onError) {
            this.callbacks.onError(new Error("Recording is empty or too short"));
          }
          resolve(null);
        } else {
          if (this.callbacks.onComplete) {
            this.callbacks.onComplete(blob, durationMs);
          }
          resolve(blob);
        }
      };

      try {
        this.mediaRecorder.stop();
      } catch (err: any) {
        logVoiceDiagnostic("Error stopping MediaRecorder", { error: err?.message || err });
        this.cleanup();
        resolve(null);
      }
    });
  }

  // Cancel recording and release all resources without triggering completion callback
  public cancel(): void {
    logVoiceDiagnostic("VoiceCaptureSession cancelled");
    this.isCapturing = false;
    if (this.maxDurationTimer) {
      clearTimeout(this.maxDurationTimer);
      this.maxDurationTimer = null;
    }
    if (this.animFrameId) {
      cancelAnimationFrame(this.animFrameId);
      this.animFrameId = null;
    }
    if (this.mediaRecorder && this.mediaRecorder.state !== "inactive") {
      try {
        this.mediaRecorder.stop();
      } catch {
        // ignore
      }
    }
    this.cleanup();
  }

  // Release all audio tracks, AudioContext and references
  private cleanup(): void {
    if (this.stream) {
      const tracks = this.stream.getTracks();
      tracks.forEach(track => {
        logVoiceDiagnostic("Stopping microphone track", { id: track.id, label: track.label });
        try {
          track.stop();
        } catch {
          // ignore
        }
      });
      this.stream = null;
    }

    if (this.audioContext) {
      try {
        this.audioContext.close();
      } catch {
        // ignore
      }
      this.audioContext = null;
    }

    this.analyser = null;
    this.mediaRecorder = null;
    this.chunks = [];
  }

  public getIsCapturing(): boolean {
    return this.isCapturing;
  }
}
