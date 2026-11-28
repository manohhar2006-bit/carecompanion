"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";
import { useAppState, ActiveReminder, ReminderHistoryItem, generateUniqueId } from "@/context/AppContext";
import { Pill, Check, Clock, AlertCircle, BellRing, Mic, MicOff, Volume2, Loader2, RotateCcw } from "lucide-react";
import {
  formatTime12h,
  getLanguageCode,
  getLocalizedFeedback,
  speakTextWithVoice,
  getSttLanguageCode,
  getLocalizedRetryPrompt,
  evaluateSpeechCommand,
  subscribeReminderTts,
  getCurrentAnnouncingReminderId,
  ReminderTtsEvent
} from "./ReminderEngine";
import {
  VoiceCaptureSession,
  getWhisperLanguageCode,
  checkMicrophonePermission,
  logVoiceDiagnostic
} from "@/lib/audioCapture";

type VoiceInteractionState =
  | "speaking"
  | "prompt_permission"
  | "listening"
  | "processing"
  | "confirmed_taken"
  | "confirmed_snooze"
  | "retry"
  | "unavailable";

type CapturePipeline = "groq" | "web_speech" | "manual";

export default function ReminderModal() {
  const {
    activeProfile,
    activeReminders,
    isFastDemoMode,
    setActiveReminders,
    setReminderHistory,
    setLastReminderTriggered,
    markAsTaken
  } = useAppState();

  // Find reminders that are actively due and need popup overlay
  const dueReminders = activeReminders.filter(r => r.status === "active");

  // Voice Interaction States
  const [voiceState, setVoiceState] = useState<VoiceInteractionState>("speaking");
  const [retryCount, setRetryCount] = useState<number>(0);
  const [isSpeechSupported, setIsSpeechSupported] = useState<boolean>(true);
  const [isUserSpeaking, setIsUserSpeaking] = useState<boolean>(false);
  const [amplitudeBars, setAmplitudeBars] = useState<number[]>([0, 0, 0, 0, 0, 0]);
  const [pipeline, setPipeline] = useState<CapturePipeline>("groq");

  // Lifecycle Refs to avoid race conditions, duplicate actions, or stale callbacks
  const voiceSessionRef = useRef<VoiceCaptureSession | null>(null);
  const recognitionRef = useRef<any>(null);
  const isListeningRef = useRef<boolean>(false);
  const actionHandledRef = useRef<boolean>(false);
  const activeReminderIdRef = useRef<string | null>(null);
  const sessionIdRef = useRef<number>(0);
  const retryCountRef = useRef<number>(0);
  const isSpeakingRef = useRef<boolean>(false);
  const retryTtsInProgressRef = useRef<boolean>(false);
  const voiceStateRef = useRef<VoiceInteractionState>("speaking");
  const confirmTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const startListeningRef = useRef<(reminderId: string) => void>(() => { });
  const pipelineRef = useRef<CapturePipeline>("groq");

  useEffect(() => {
    voiceStateRef.current = voiceState;
  }, [voiceState]);

  useEffect(() => {
    pipelineRef.current = pipeline;
  }, [pipeline]);

  // Clear pending confirmation timeout and cleanup recording on unmount
  useEffect(() => {
    return () => {
      if (confirmTimeoutRef.current) {
        clearTimeout(confirmTimeoutRef.current);
      }
      if (voiceSessionRef.current) {
        voiceSessionRef.current.cancel();
        voiceSessionRef.current = null;
      }
      if (recognitionRef.current) {
        try {
          recognitionRef.current.abort();
        } catch {
          // ignore
        }
        recognitionRef.current = null;
      }
    };
  }, []);

  // Check Groq Whisper transcription API availability
  useEffect(() => {
    let isMounted = true;
    async function detectPipeline() {
      try {
        const res = await fetch("/api/transcribe-voice");
        if (res.ok) {
          const data = await res.json();
          if (isMounted) {
            if (data.configured) {
              setPipeline("groq");
              logVoiceDiagnostic("Pipeline configured: Groq Whisper (whisper-large-v3)");
            } else {
              // Fallback to browser SpeechRecognition if available
              const hasSpeechRec = typeof window !== "undefined" &&
                Boolean((window as any).SpeechRecognition || (window as any).webkitSpeechRecognition);
              setPipeline(hasSpeechRec ? "web_speech" : "manual");
              logVoiceDiagnostic("Groq key missing, falling back", {
                fallback: hasSpeechRec ? "web_speech" : "manual",
              });
            }
          }
        }
      } catch {
        if (isMounted) {
          const hasSpeechRec = typeof window !== "undefined" &&
            Boolean((window as any).SpeechRecognition || (window as any).webkitSpeechRecognition);
          setPipeline(hasSpeechRec ? "web_speech" : "manual");
        }
      }
    }
    detectPipeline();
    return () => {
      isMounted = false;
    };
  }, []);

  // Safely stop microphone capture and release all tracks
  const stopListening = useCallback(() => {
    isListeningRef.current = false;
    sessionIdRef.current += 1;
    setIsUserSpeaking(false);
    setAmplitudeBars([0, 0, 0, 0, 0, 0]);

    if (voiceSessionRef.current) {
      try {
        voiceSessionRef.current.cancel();
      } catch {
        // Ignore exception
      }
      voiceSessionRef.current = null;
    }

    if (recognitionRef.current) {
      try {
        recognitionRef.current.abort();
      } catch {
        // Ignore abort exception
      }
      recognitionRef.current = null;
    }
  }, []);

  // Handle Dose Taken (Preserving existing logic + stopping mic first)
  const handleTaken = useCallback((reminder: ActiveReminder, isVoice: boolean = false) => {
    if (actionHandledRef.current) return;
    actionHandledRef.current = true;
    stopListening();
    if (!activeProfile) return;

    // 1. Log taken in AppContext trackingLogs
    markAsTaken(reminder.medicineId, reminder.date, reminder.timeSlot);

    // 2. Play feedback sound
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      const feedbackText = getLocalizedFeedback(activeProfile.language, activeProfile.name, "taken");
      const targetLangCode = getLanguageCode(activeProfile.language);
      speakTextWithVoice(feedbackText, targetLangCode, activeProfile.language, 0.85);
    }

    // 3. Add to history
    const now = new Date();
    const currentHHMM = `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
    const historyItem: ReminderHistoryItem = {
      id: generateUniqueId("hist"),
      medicineId: reminder.medicineId,
      medicineName: reminder.medicineName,
      dosage: reminder.dosage,
      timeSlot: reminder.timeSlot,
      scheduledTime: reminder.scheduledTime,
      timestamp: currentHHMM,
      date: reminder.date,
      status: "taken"
    };
    setReminderHistory(prev => [historyItem, ...prev]);
    setLastReminderTriggered(historyItem);

    if (isVoice) {
      // Show brief confirmation feedback in modal before closing
      setVoiceState("confirmed_taken");
      confirmTimeoutRef.current = setTimeout(() => {
        setActiveReminders(prev => prev.filter(r => r.id !== reminder.id));
      }, 1000);
    } else {
      // Manual click: close popup immediately
      setActiveReminders(prev => prev.filter(r => r.id !== reminder.id));
    }
  }, [activeProfile, markAsTaken, setActiveReminders, setReminderHistory, setLastReminderTriggered, stopListening]);

  // Handle Snooze (Preserving existing logic + stopping mic first)
  const handleSnooze = useCallback((reminder: ActiveReminder, isVoice: boolean = false) => {
    if (actionHandledRef.current) return;
    actionHandledRef.current = true;
    stopListening();
    if (!activeProfile) return;

    const nextInterval = isFastDemoMode ? 1 * 60 * 1000 : 5 * 60 * 1000;

    // Play voice feedback
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      const feedbackText = getLocalizedFeedback(activeProfile.language, activeProfile.name, "snoozed", isFastDemoMode);
      const targetLangCode = getLanguageCode(activeProfile.language);
      speakTextWithVoice(feedbackText, targetLangCode, activeProfile.language, 0.85);
    }

    // Log snooze in history
    const now = new Date();
    const currentHHMM = `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
    const historyItem: ReminderHistoryItem = {
      id: generateUniqueId("hist"),
      medicineId: reminder.medicineId,
      medicineName: reminder.medicineName,
      dosage: reminder.dosage,
      timeSlot: reminder.timeSlot,
      scheduledTime: reminder.scheduledTime,
      timestamp: currentHHMM,
      date: reminder.date,
      status: "snoozed"
    };
    setReminderHistory(prev => [historyItem, ...prev]);
    setLastReminderTriggered(historyItem);

    const updateSnoozeState = () => {
      setActiveReminders(prev =>
        prev.map(r =>
          r.id === reminder.id
            ? {
              ...r,
              status: "snoozed",
              lastTriggeredTime: Date.now(),
              nextTriggerTime: Date.now() + nextInterval
            }
            : r
        )
      );
    };

    if (isVoice) {
      // Show brief snooze confirmation feedback before closing
      setVoiceState("confirmed_snooze");
      confirmTimeoutRef.current = setTimeout(() => {
        updateSnoozeState();
      }, 1000);
    } else {
      updateSnoozeState();
    }
  }, [activeProfile, isFastDemoMode, setActiveReminders, setReminderHistory, setLastReminderTriggered, stopListening]);

  // Gentle retry handling (Max 2 automatic retries)
  const triggerRetry = useCallback((reminderId: string, currentSessionId: number) => {
    if (actionHandledRef.current || sessionIdRef.current !== currentSessionId) return;

    stopListening();

    if (retryCountRef.current < 2) {
      retryCountRef.current += 1;
      setRetryCount(retryCountRef.current);
      setVoiceState("retry");

      if (typeof window !== "undefined" && "speechSynthesis" in window) {
        retryTtsInProgressRef.current = true;
        const retryPrompt = getLocalizedRetryPrompt(activeProfile?.language);
        const targetLangCode = getLanguageCode(activeProfile?.language);

        speakTextWithVoice(
          retryPrompt,
          targetLangCode,
          activeProfile?.language,
          0.85,
          1.0,
          undefined,
          () => {
            // After retry TTS ends, allow another listening attempt
            retryTtsInProgressRef.current = false;
            if (!actionHandledRef.current && sessionIdRef.current === currentSessionId) {
              setTimeout(() => {
                if (!actionHandledRef.current && sessionIdRef.current === currentSessionId) {
                  startListeningRef.current(reminderId);
                }
              }, 300);
            }
          },
          () => {
            retryTtsInProgressRef.current = false;
            if (!actionHandledRef.current && sessionIdRef.current === currentSessionId) {
              startListeningRef.current(reminderId);
            }
          }
        );
      } else {
        setTimeout(() => {
          if (!actionHandledRef.current && sessionIdRef.current === currentSessionId) {
            startListeningRef.current(reminderId);
          }
        }, 400);
      }
    } else {
      // Limit retries to two automatic attempts. Stop listening and leave touch buttons available.
      setVoiceState("retry");
      isListeningRef.current = false;
    }
  }, [activeProfile, stopListening]);

  // Start microphone capture for the active reminder
  const startListeningForReminder = useCallback(async (reminderId: string) => {
    if (actionHandledRef.current || isSpeakingRef.current || retryTtsInProgressRef.current) return;
    if (typeof window === "undefined") return;

    stopListening();

    const currentSessionId = ++sessionIdRef.current;
    activeReminderIdRef.current = reminderId;

    // Check permission state first
    const permState = await checkMicrophonePermission();
    if (permState === "denied") {
      logVoiceDiagnostic("Microphone access is explicitly denied in browser");
      setVoiceState("unavailable");
      return;
    }

    const currentPipeline = pipelineRef.current;

    // --- PIPELINE 1: GROQ WHISPER CAPTURE ---
    if (currentPipeline === "groq") {
      logVoiceDiagnostic("Starting Groq Whisper voice capture session", { reminderId, sessionId: currentSessionId });

      try {
        const session = new VoiceCaptureSession();
        voiceSessionRef.current = session;
        isListeningRef.current = true;
        setVoiceState("listening");
        setIsUserSpeaking(false);
        setAmplitudeBars([0, 0, 0, 0, 0, 0]);

        await session.start({
          onAmplitude: (bars) => {
            if (sessionIdRef.current !== currentSessionId) return;
            setAmplitudeBars(bars);
          },
          onSpeechStart: () => {
            if (sessionIdRef.current !== currentSessionId || actionHandledRef.current) return;
            setIsUserSpeaking(true);
          },
          onSpeechEnd: () => {
            if (sessionIdRef.current !== currentSessionId || actionHandledRef.current) return;
            setIsUserSpeaking(false);
          },
          onComplete: async (blob, durationMs) => {
            if (sessionIdRef.current !== currentSessionId || actionHandledRef.current) return;
            setIsUserSpeaking(false);
            setVoiceState("processing");

            const targetReminder = dueReminders.find(r => r.id === reminderId) || dueReminders[0];
            if (!targetReminder) return;

            try {
              const formData = new FormData();
              formData.append("file", blob, "command.webm");
              const whisperLang = getWhisperLanguageCode(activeProfile?.language);
              if (whisperLang) {
                formData.append("language", whisperLang);
              }

              logVoiceDiagnostic("Sending audio to /api/transcribe-voice", {
                size: blob.size,
                durationMs,
                whisperLang: whisperLang || "auto",
              });

              const res = await fetch("/api/transcribe-voice", {
                method: "POST",
                body: formData,
              });

              if (!res.ok) {
                const errData = await res.json().catch(() => ({}));
                logVoiceDiagnostic("Transcribe API returned error", { status: res.status, errData });
                triggerRetry(reminderId, currentSessionId);
                return;
              }

              const data = await res.json();
              const transcript = (data.text || "").trim();
              logVoiceDiagnostic("Transcription result received", { transcript });

              if (!transcript) {
                triggerRetry(reminderId, currentSessionId);
                return;
              }

              // Evaluate command using Whisper safety rules
              const evaluation = evaluateSpeechCommand(transcript, undefined, "whisper");
              logVoiceDiagnostic("Voice command evaluation", {
                action: evaluation.action,
                matchedPhrase: evaluation.matchedPhrase,
                reason: evaluation.reason,
              });

              if (evaluation.action === "taken") {
                handleTaken(targetReminder, true);
              } else if (evaluation.action === "snooze") {
                handleSnooze(targetReminder, true);
              } else {
                triggerRetry(reminderId, currentSessionId);
              }
            } catch (networkErr: any) {
              logVoiceDiagnostic("Network error uploading audio", { error: networkErr?.message || networkErr });
              triggerRetry(reminderId, currentSessionId);
            }
          },
          onError: (err: Error) => {
            if (sessionIdRef.current !== currentSessionId) return;
            logVoiceDiagnostic("Voice session callback error", { error: err.message });
            if (err.name === "NotAllowedError" || err.message?.includes("Permission denied")) {
              setVoiceState("unavailable");
            } else {
              triggerRetry(reminderId, currentSessionId);
            }
          },
        });
      } catch (err: any) {
        if (sessionIdRef.current !== currentSessionId) return;
        logVoiceDiagnostic("Failed to start voice capture session", {
          name: err?.name,
          message: err?.message,
        });
        if (err?.name === "NotAllowedError" || err?.name === "PermissionDeniedError") {
          setVoiceState("unavailable");
        } else {
          // If MediaRecorder or getUserMedia failed, try browser SpeechRecognition fallback
          const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
          if (SpeechRecognition) {
            logVoiceDiagnostic("Falling back to browser SpeechRecognition");
            setPipeline("web_speech");
            pipelineRef.current = "web_speech";
            startListeningRef.current(reminderId);
          } else {
            setVoiceState("unavailable");
          }
        }
      }
      return;
    }

    // --- PIPELINE 2: BROWSER SPEECH RECOGNITION FALLBACK ---
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setIsSpeechSupported(false);
      setVoiceState("unavailable");
      return;
    }

    try {
      const recognition = new SpeechRecognition();
      recognitionRef.current = recognition;
      recognition.continuous = false;
      recognition.interimResults = true;
      recognition.maxAlternatives = 1;
      recognition.lang = getSttLanguageCode(activeProfile?.language);

      recognition.onstart = () => {
        if (sessionIdRef.current !== currentSessionId) return;
        isListeningRef.current = true;
        setVoiceState("listening");
        setIsUserSpeaking(false);
        logVoiceDiagnostic("Browser SpeechRecognition started");
      };

      recognition.onspeechstart = () => {
        if (sessionIdRef.current !== currentSessionId || actionHandledRef.current) return;
        setIsUserSpeaking(true);
      };

      recognition.onspeechend = () => {
        if (sessionIdRef.current !== currentSessionId || actionHandledRef.current) return;
        setIsUserSpeaking(false);
      };

      recognition.onresult = (event: any) => {
        if (sessionIdRef.current !== currentSessionId || actionHandledRef.current) return;

        let finalTranscript = "";
        let finalConfidence = 0;
        let hasFinal = false;

        for (let i = event.resultIndex; i < event.results.length; ++i) {
          if (event.results[i].isFinal) {
            hasFinal = true;
            finalTranscript += event.results[i][0].transcript;
            finalConfidence = event.results[i][0].confidence;
          }
        }

        if (hasFinal) {
          setIsUserSpeaking(false);
          setVoiceState("processing");

          const targetReminder = dueReminders.find(r => r.id === reminderId) || dueReminders[0];
          if (!targetReminder) return;

          const evaluation = evaluateSpeechCommand(finalTranscript, finalConfidence, "web_speech");

          if (evaluation.action === "taken") {
            handleTaken(targetReminder, true);
          } else if (evaluation.action === "snooze") {
            handleSnooze(targetReminder, true);
          } else {
            triggerRetry(reminderId, currentSessionId);
          }
        } else {
          setIsUserSpeaking(true);
          setVoiceState("listening");
        }
      };

      recognition.onerror = (event: any) => {
        if (sessionIdRef.current !== currentSessionId) return;
        isListeningRef.current = false;
        setIsUserSpeaking(false);
        logVoiceDiagnostic("Browser SpeechRecognition error", { error: event.error });

        if (event.error === "not-allowed" || event.error === "service-not-allowed") {
          setVoiceState("unavailable");
        } else if (event.error === "no-speech") {
          triggerRetry(reminderId, currentSessionId);
        } else if (event.error === "network") {
          setVoiceState("unavailable");
        } else if (event.error !== "aborted") {
          if (!actionHandledRef.current && retryCountRef.current < 2) {
            triggerRetry(reminderId, currentSessionId);
          } else {
            setVoiceState("unavailable");
          }
        }
      };

      recognition.onend = () => {
        if (sessionIdRef.current !== currentSessionId) return;
        isListeningRef.current = false;
        setIsUserSpeaking(false);
        if (!actionHandledRef.current && !isSpeakingRef.current && !retryTtsInProgressRef.current) {
          triggerRetry(reminderId, currentSessionId);
        }
      };

      recognition.start();
    } catch (err: any) {
      logVoiceDiagnostic("Could not start SpeechRecognition", { error: err?.message || err });
      setVoiceState("unavailable");
    }
  }, [activeProfile, dueReminders, handleTaken, handleSnooze, stopListening, triggerRetry]);

  useEffect(() => {
    startListeningRef.current = startListeningForReminder;
  }, [startListeningForReminder]);

  const currentDueId = dueReminders[0]?.id;
  const activeProfileId = activeProfile?.id;

  // Connect TTS completion to Microphone Capture
  useEffect(() => {
    if (typeof window === "undefined" || !currentDueId) return;

    actionHandledRef.current = false;
    activeReminderIdRef.current = currentDueId;

    // Check if speech synthesis is currently active for this reminder
    const isCurrentlySpeaking =
      (window.speechSynthesis && window.speechSynthesis.speaking) ||
      getCurrentAnnouncingReminderId() === currentDueId;

    if (isCurrentlySpeaking) {
      isSpeakingRef.current = true;
      setVoiceState("speaking");
    } else {
      isSpeakingRef.current = false;
      // Check microphone permission before initiating capture
      checkMicrophonePermission().then((perm) => {
        if (perm === "denied") {
          setVoiceState("unavailable");
          return;
        }
        if (perm === "prompt") {
          setVoiceState("prompt_permission");
          return;
        }
        // Permission is granted: start listening after a 400ms delay to avoid acoustic bleed
        const timer = setTimeout(() => {
          if (!actionHandledRef.current && !isSpeakingRef.current) {
            startListeningRef.current(currentDueId);
          }
        }, 400);

        return () => {
          clearTimeout(timer);
          stopListening();
        };
      });
    }

    // Subscribe to Reminder Announcement TTS events from ReminderEngine
    const unsubscribe = subscribeReminderTts((event: ReminderTtsEvent) => {
      if (actionHandledRef.current) return;

      if (event.type === "start" && event.reminderId === currentDueId) {
        isSpeakingRef.current = true;
        setVoiceState("speaking");
        stopListening();
      } else if (event.type === "end" && event.reminderId === currentDueId) {
        // TTS has finished: wait 400ms to clear acoustic room echo before starting microphone
        isSpeakingRef.current = false;
        retryCountRef.current = 0;
        setRetryCount(0);

        checkMicrophonePermission().then((perm) => {
          if (perm === "denied") {
            setVoiceState("unavailable");
            return;
          }
          if (perm === "prompt") {
            setVoiceState("prompt_permission");
            return;
          }
          setTimeout(() => {
            if (!actionHandledRef.current && !isSpeakingRef.current) {
              startListeningRef.current(event.reminderId);
            }
          }, 400);
        });
      } else if (event.type === "error" && event.reminderId === currentDueId) {
        isSpeakingRef.current = false;
        startListeningRef.current(event.reminderId);
      }
    });

    return () => {
      unsubscribe();
      stopListening();
    };
  }, [currentDueId, activeProfileId, stopListening]);

  // One-time accessible Enable Microphone interaction for first-time permission grant
  const handleEnableMicrophone = () => {
    actionHandledRef.current = false;
    if (currentDueId) {
      startListeningRef.current(currentDueId);
    }
  };

  // Manual retry click handler
  const handleManualVoiceRetry = () => {
    retryCountRef.current = 0;
    setRetryCount(0);
    actionHandledRef.current = false;
    if (currentDueId) {
      startListeningRef.current(currentDueId);
    }
  };

  if (dueReminders.length === 0 || !activeProfile) return null;

  return (
    <div className="fixed inset-0 z-100 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-md animate-fade-in print:hidden">
      <div className="w-full max-w-lg bg-white dark:bg-dark-card-primary rounded-3xl border border-red-100 dark:border-dark-border shadow-2xl overflow-hidden relative animate-scale-up border-t-8 border-t-teal-600 dark:border-t-teal-primary transition-colors duration-200">

        {/* Ringing Bell Banner */}
        <div className="bg-red-50/50 dark:bg-rose-950/20 p-6 flex flex-col items-center justify-center text-center border-b border-slate-100 dark:border-dark-border">
          <div className="w-16 h-16 rounded-2xl bg-red-100/60 dark:bg-rose-950/40 text-red-650 dark:text-rose-400 flex items-center justify-center border border-red-200 dark:border-rose-900/50 shadow-xs mb-3 animate-[bounce_1.5s_infinite]">
            <BellRing className="h-8 w-8 text-red-650 dark:text-rose-400 animate-pulse" />
          </div>
          <span className="text-[10px] bg-red-100 dark:bg-rose-950/40 text-red-800 dark:text-rose-300 border border-transparent dark:border-rose-900/50 font-black px-3 py-1 rounded-full uppercase tracking-widest">
            Medication Due Now
          </span>
          <h2 className="text-xl font-black text-slate-800 dark:text-white mt-3">
            Hello {activeProfile.name}, it's time for your medicine!
          </h2>
          <p className="text-slate-800 dark:text-dark-text-secondary text-xs mt-1">
            Please take your dose as prescribed. Spoken caregiver cues are active.
          </p>
        </div>

        {/* Hands-Free Voice Interaction Status Indicator */}
        <div className="mx-6 mt-4 p-3 rounded-2xl bg-slate-50 dark:bg-dark-bg-secondary border border-slate-200/80 dark:border-dark-border flex items-center justify-between gap-3 text-xs transition-all duration-200">
          <div className="flex items-center gap-3 min-w-0">
            {/* Dynamic Status Icon */}
            {voiceState === "speaking" && (
              <div className="w-8 h-8 rounded-xl bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400 border border-blue-200 dark:border-blue-900/60 flex items-center justify-center shrink-0">
                <Volume2 className="h-4.5 w-4.5 animate-pulse" />
              </div>
            )}
            {voiceState === "prompt_permission" && (
              <div className="w-8 h-8 rounded-xl bg-teal-50 dark:bg-teal-950/40 text-teal-600 dark:text-teal-primary border border-teal-200 dark:border-teal-900/60 flex items-center justify-center shrink-0">
                <Mic className="h-4.5 w-4.5" />
              </div>
            )}
            {voiceState === "listening" && (
              <div
                className={`relative w-8 h-8 rounded-xl border flex items-center justify-center shrink-0 transition-all ${
                  isUserSpeaking
                    ? "bg-emerald-100 dark:bg-emerald-950/70 text-emerald-600 dark:text-emerald-400 border-emerald-400 dark:border-emerald-600 shadow-sm shadow-emerald-500/20"
                    : "bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 border-emerald-200 dark:border-emerald-900/60"
                }`}
              >
                <span className={`absolute inset-0 rounded-xl bg-emerald-400/30 dark:bg-emerald-500/20 ${isUserSpeaking ? "animate-ping" : ""}`}></span>
                <Mic className={`h-4.5 w-4.5 relative z-10 text-emerald-600 dark:text-emerald-400 ${isUserSpeaking ? "scale-110" : "animate-pulse"}`} />
              </div>
            )}
            {voiceState === "processing" && (
              <div className="w-8 h-8 rounded-xl bg-teal-50 dark:bg-teal-950/40 text-teal-600 dark:text-teal-primary border border-teal-200 dark:border-teal-900/60 flex items-center justify-center shrink-0">
                <Loader2 className="h-4.5 w-4.5 animate-spin text-teal-600 dark:text-teal-primary" />
              </div>
            )}
            {voiceState === "confirmed_taken" && (
              <div className="w-8 h-8 rounded-xl bg-emerald-100 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 border border-emerald-300 dark:border-emerald-700 flex items-center justify-center shrink-0 animate-scale-up">
                <Check className="h-5 w-5 text-emerald-600 dark:text-emerald-400 stroke-[3]" />
              </div>
            )}
            {voiceState === "confirmed_snooze" && (
              <div className="w-8 h-8 rounded-xl bg-amber-100 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400 border border-amber-300 dark:border-amber-700 flex items-center justify-center shrink-0 animate-scale-up">
                <Clock className="h-5 w-5 text-amber-600 dark:text-amber-400 stroke-[2.5]" />
              </div>
            )}
            {voiceState === "retry" && (
              <div className="w-8 h-8 rounded-xl bg-amber-50 dark:bg-amber-950/40 text-amber-600 dark:text-amber-400 border border-amber-200 dark:border-amber-900/60 flex items-center justify-center shrink-0">
                <AlertCircle className="h-4.5 w-4.5 text-amber-600 dark:text-amber-400" />
              </div>
            )}
            {voiceState === "unavailable" && (
              <div className="w-8 h-8 rounded-xl bg-slate-100 dark:bg-dark-card-nested text-slate-500 dark:text-dark-text-muted border border-slate-200 dark:border-dark-border flex items-center justify-center shrink-0">
                <MicOff className="h-4.5 w-4.5" />
              </div>
            )}

            {/* Status Label & Microcopy */}
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="font-extrabold text-slate-800 dark:text-white text-xs leading-snug">
                  {voiceState === "speaking" && "CareCompanion is announcing your medicine..."}
                  {voiceState === "prompt_permission" && "Enable microphone for hands-free confirmation"}
                  {voiceState === "listening" && (isUserSpeaking ? "Hearing your voice..." : "Listening... Say Taken or Snooze")}
                  {voiceState === "processing" && (pipeline === "groq" ? "Transcribing with Groq Whisper..." : "Checking your response...")}
                  {voiceState === "confirmed_taken" && "Confirmed! Medicine marked as Taken."}
                  {voiceState === "confirmed_snooze" && "Confirmed! Medicine snoozed."}
                  {voiceState === "retry" && "Sorry, please repeat."}
                  {voiceState === "unavailable" && "Voice input unavailable. Please use the buttons below."}
                </span>
              </div>
              <p className="text-[10px] text-slate-500 dark:text-dark-text-muted mt-0.5 truncate">
                {voiceState === "listening" && (isUserSpeaking ? "Real microphone audio capturing..." : `Hands-free voice recognition active • ${pipeline === "groq" ? "Groq Whisper STT" : "Browser Speech"}`)}
                {voiceState === "prompt_permission" && "Tap 'Enable Microphone' below to speak your response"}
                {voiceState === "speaking" && "Microphone activates automatically once announcement ends"}
                {voiceState === "processing" && "Evaluating speech safety threshold"}
                {voiceState === "confirmed_taken" && "Closing reminder popup..."}
                {voiceState === "confirmed_snooze" && (isFastDemoMode ? "Snoozed for 1 minute. Closing..." : "Snoozed for 5 minutes. Closing...")}
                {voiceState === "retry" && (retryCount >= 2 ? "Automatic retries paused. Touch buttons or tap Retry." : `Attempt ${retryCount} of 2`)}
                {voiceState === "unavailable" && "Microphone permissions or audio device required"}
              </p>
            </div>
          </div>

          {/* Right Side: Live Voice Waveform, Action Badges, OR Retry / Permission Buttons */}
          {voiceState === "prompt_permission" && (
            <button
              type="button"
              onClick={handleEnableMicrophone}
              className="px-3 py-1.5 text-xs font-bold text-white bg-teal-600 hover:bg-teal-700 dark:bg-teal-primary dark:hover:bg-teal-600 rounded-xl transition-all shadow-xs flex items-center gap-1.5 cursor-pointer shrink-0"
              title="Click to grant microphone permission"
            >
              <Mic className="h-3.5 w-3.5" />
              <span>Enable Mic</span>
            </button>
          )}

          {(voiceState === "listening" || voiceState === "processing") && (
            <div
              className={`flex items-center gap-1 px-2.5 py-1.5 rounded-xl border shrink-0 h-8 transition-colors ${
                isUserSpeaking || amplitudeBars.some(b => b > 0.05)
                  ? "bg-emerald-100/70 dark:bg-emerald-950/60 border-emerald-300 dark:border-emerald-700 shadow-2xs"
                  : "bg-slate-100/60 dark:bg-dark-card-nested border-slate-200 dark:border-dark-border"
              }`}
              aria-label={isUserSpeaking ? "Voice detected, capturing audio" : "Microphone listening"}
              role="status"
            >
              {/* Real Audio Waveform responding directly to AnalyserNode audio frequency data */}
              <div className="flex items-end gap-1 h-6">
                {[1, 2, 3, 4, 5, 6].map((barIndex) => {
                  const barLevel = amplitudeBars[barIndex - 1] || 0;
                  const dynamicHeight = Math.max(4, Math.round(barLevel * 24));
                  let barClass = "w-1 rounded-full transition-all duration-150 ";

                  if (voiceState === "listening") {
                    if (isUserSpeaking || barLevel > 0.05) {
                      barClass += "bg-emerald-600 dark:bg-emerald-400";
                    } else {
                      barClass += "bg-emerald-400/40 dark:bg-emerald-400/30";
                    }
                  } else if (voiceState === "processing") {
                    barClass += "bg-teal-400 dark:bg-teal-primary/60";
                  } else {
                    barClass += "bg-emerald-400/40 dark:bg-emerald-400/30";
                  }

                  return (
                    <span
                      key={barIndex}
                      className={barClass}
                      style={{ height: voiceState === "listening" ? `${dynamicHeight}px` : "4px" }}
                    />
                  );
                })}
              </div>
            </div>
          )}

          {voiceState === "confirmed_taken" && (
            <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-700 shrink-0 h-8 font-extrabold text-[11px] animate-scale-up shadow-2xs">
              <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400 stroke-[3]" />
              <span>Taken ✓</span>
            </div>
          )}

          {voiceState === "confirmed_snooze" && (
            <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 border border-amber-300 dark:border-amber-700 shrink-0 h-8 font-extrabold text-[11px] animate-scale-up shadow-2xs">
              <Clock className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400 stroke-[2.5]" />
              <span>Snoozed ⏰</span>
            </div>
          )}

          {/* Manual Retry Mic Button */}
          {(voiceState === "retry" || voiceState === "unavailable") && isSpeechSupported && (
            <button
              type="button"
              onClick={handleManualVoiceRetry}
              className="px-2.5 py-1.5 text-xs font-bold text-teal-700 dark:text-teal-highlight bg-teal-50 dark:bg-dark-card-secondary hover:bg-teal-100 dark:hover:bg-dark-card-nested border border-teal-200 dark:border-dark-border rounded-xl transition-all shrink-0 flex items-center gap-1 shadow-2xs hover:scale-102 cursor-pointer"
              title="Restart voice listening"
            >
              <RotateCcw className="h-3 w-3" />
              <span>Retry Mic</span>
            </button>
          )}
        </div>

        {/* List of Due Medicines */}
        <div className="p-6 space-y-4 max-h-[300px] overflow-y-auto">
          {dueReminders.map(reminder => (
            <div key={reminder.id} className="bg-slate-50 dark:bg-dark-card-secondary border border-slate-200 dark:border-dark-border rounded-2xl p-4 space-y-3">
              <div className="flex items-start gap-3">
                <div className="rounded-xl bg-teal-50 dark:bg-dark-card-nested text-teal-600 dark:text-teal-primary p-2.5 shrink-0 border border-teal-100 dark:border-dark-border shadow-2xs">
                  <Pill className="h-6 w-6 text-teal-600 dark:text-teal-primary" />
                </div>
                <div className="space-y-1">
                  <h3 className="text-lg font-black text-slate-900 dark:text-white leading-tight">
                    {reminder.medicineName}
                  </h3>
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-700 dark:text-dark-text-secondary font-semibold">
                    <span>Dosage: <strong className="text-slate-800 dark:text-dark-text-body">{reminder.dosage}</strong></span>
                    <span>•</span>
                    <span className="capitalize">Routine: <strong className="text-slate-800 dark:text-dark-text-body">{reminder.timeSlot}</strong></span>
                    <span>•</span>
                    <span>Time: <strong className="text-slate-800 dark:text-dark-text-body">{formatTime12h(reminder.scheduledTime)}</strong></span>
                  </div>
                  {reminder.notes && (
                    <p className="text-xs text-slate-750 dark:text-amber-300 italic bg-amber-50 dark:bg-amber-950/30 border border-amber-100 dark:border-amber-900/50 p-2 rounded-lg mt-2 flex items-start gap-1">
                      <AlertCircle className="h-3.5 w-3.5 text-amber-600 shrink-0 mt-0.5" />
                      <span><strong>Special Note:</strong> {reminder.notes}</span>
                    </p>
                  )}
                </div>
              </div>

              {/* Action Buttons for Each Medicine - ALWAYS FULLY OPERATIONAL */}
              <div className="flex flex-col sm:flex-row gap-3 pt-2 border-t border-slate-200/60 dark:border-dark-border">
                <button
                  onClick={() => handleTaken(reminder)}
                  className="flex-1 py-3 px-4 text-sm font-bold text-white bg-emerald-600 hover:bg-emerald-700 rounded-xl shadow-md transition-all flex items-center justify-center gap-1.5 hover:scale-[1.02] cursor-pointer"
                >
                  <Check className="h-4.5 w-4.5" />
                  <span>I Have Taken It</span>
                </button>
                <button
                  onClick={() => handleSnooze(reminder)}
                  className="py-3 px-4 text-sm font-bold text-amber-800 dark:text-amber-300 bg-amber-550/10 dark:bg-amber-950/30 hover:bg-amber-500/20 dark:hover:bg-amber-900/40 border border-amber-200 dark:border-amber-900/50 rounded-xl transition-all flex items-center justify-center gap-1.5 hover:scale-[1.02] cursor-pointer"
                >
                  <Clock className="h-4.5 w-4.5 text-amber-700 dark:text-amber-400" />
                  <span>Remind Me in {isFastDemoMode ? "1 Min" : "5 Mins"}</span>
                </button>
              </div>
            </div>
          ))}
        </div>

        {/* Modal Footer Info */}
        <div className="bg-slate-50 dark:bg-dark-bg-secondary px-6 py-4 border-t border-slate-100 dark:border-dark-border text-center">
          <p className="text-[10px] text-slate-800 dark:text-dark-text-muted font-bold tracking-wider uppercase">
            Escalation Active • Caregivers notified automatically if dose is missed
          </p>
        </div>

      </div>
    </div>
  );
}
