"use client";

import React, { useState, useEffect } from "react";
import { useAppState } from "@/context/AppContext";
import {
  Volume2,
  Settings,
  Check,
  Clock,
  AlertCircle,
  HelpCircle,
  Megaphone,
  Pill,
  BellRing
} from "lucide-react";
import Link from "next/link";
import { formatTime12h, getActiveVoice, getLocalizedReminder, speakTextWithVoice, getLocalizedFeedback } from "@/components/ReminderEngine";

export default function VoiceRemindersPage() {
  const { activeProfile, medicines, trackingLogs, markAsTaken, updateProfile } = useAppState();

  const [mounted, setMounted] = useState(false);
  const [currentDate, setCurrentDate] = useState("");
  const [speechRate, setSpeechRate] = useState(0.82); // Slower friendly speed
  const [speechPitch, setSpeechPitch] = useState(1.0);
  const [isPlaying, setIsPlaying] = useState<string | null>(null); // key of playing item

  // Alert Simulator states
  const [activeAlert, setActiveAlert] = useState<{
    medicineId: string;
    name: string;
    dosage: string;
    timeSlot: string;
    notes: string;
    exactTime: string;
  } | null>(null);

  const [isAlertVisible, setIsAlertVisible] = useState(false);
  const [isAudioMuted, setIsAudioMuted] = useState(false);
  const [detectedVoiceName, setDetectedVoiceName] = useState("Loading voices...");

  useEffect(() => {
    setMounted(true);
    setCurrentDate(new Date().toISOString().split("T")[0]);
  }, []);

  useEffect(() => {
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.getVoices();
    }
  }, []);

  useEffect(() => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) {
      setDetectedVoiceName("Speech Synthesis unsupported");
      return;
    }

    const updateVoice = () => {
      const voice = getActiveVoice(activeProfile?.language);
      if (voice) {
        setDetectedVoiceName(`${voice.name} (${voice.lang})`);
      } else {
        setDetectedVoiceName("System Default / Fallback");
      }
    };

    updateVoice();
    window.speechSynthesis.onvoiceschanged = updateVoice;

    return () => {
      if (typeof window !== "undefined" && "speechSynthesis" in window) {
        window.speechSynthesis.onvoiceschanged = null;
      }
    };
  }, [activeProfile?.language]);

  if (!mounted) return null;

  // Safety check if profile is loaded
  if (!activeProfile) {
    return (
      <div className="max-w-xl mx-auto px-4 py-24 text-center space-y-6">
        <div className="mx-auto w-16 h-16 rounded-full bg-amber-50 text-amber-600 dark:bg-amber-950/30 dark:text-amber-400 dark:border-amber-900/50 flex items-center justify-center border border-amber-200 animate-pulse shadow-sm">
          <AlertCircle className="h-8 w-8" />
        </div>
        <div className="space-y-2">
          <h2 className="text-2xl font-black text-slate-800 dark:text-white">No Patient Profile Loaded</h2>
          <p className="text-slate-800 dark:text-dark-text-secondary text-sm leading-relaxed">
            Please select an existing patient file or register a new one to configure voice reminder schedules.
          </p>
        </div>
        <Link
          href="/patients"
          className="inline-flex items-center justify-center px-6 py-3 border border-transparent text-sm font-bold rounded-xl text-white bg-teal-600 dark:bg-teal-primary hover:bg-teal-700 dark:hover:bg-teal-secondary shadow-md transition-all"
        >
          Go to Patients Portal
        </Link>
      </div>
    );
  }

  const sampleMedName = medicines[0]?.name || "Amlodipine";
  const sampleDosage = medicines[0]?.dosage || "5mg";
  const sampleTimeSlot = medicines[0]?.timeOfDay[0] || "morning";
  const previewData = getLocalizedReminder(
    activeProfile?.language,
    activeProfile?.name || "Patient",
    sampleMedName,
    sampleDosage,
    sampleTimeSlot
  );
  const previewText = previewData.speechText;

  // Generate today's schedule for voice playback
  interface TodayDose {
    reminderTimeId: string;
    medicineId: string;
    name: string;
    dosage: string;
    notes: string;
    timeSlot: string;
    exactTime: string;
    status: "taken" | "missed" | "pending";
  }

  const todayDoses: TodayDose[] = [];

  medicines.forEach((med) => {
    if (!med.active) return;
    med.reminderTimes.forEach((rt) => {
      const log = trackingLogs.find(
        (l) => l.medicineId === med.id && l.date === currentDate && l.timeSlot === rt.timeSlot
      );
      todayDoses.push({
        reminderTimeId: rt.id,
        medicineId: med.id,
        name: med.name,
        dosage: med.dosage,
        notes: med.notes,
        timeSlot: rt.timeSlot,
        exactTime: rt.time,
        status: log ? log.status : "pending",
      });
    });
  });

  const playVoiceReminder = (medName: string, dosage: string, timeSlot: string, idKey: string) => {
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      setIsPlaying(idKey);

      const { langCode, speechText } = getLocalizedReminder(
        activeProfile?.language,
        activeProfile.name,
        medName,
        dosage,
        timeSlot
      );

      speakTextWithVoice(
        speechText,
        langCode,
        activeProfile?.language,
        speechRate,
        speechPitch,
        undefined,
        () => setIsPlaying(null),
        () => setIsPlaying(null)
      );
    } else {
      alert("Voice synthesis is not supported on this browser.");
    }
  };

  const playGeneralTest = () => {
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      setIsPlaying("test-general");

      const testMedName = medicines[0]?.name || "Amlodipine";
      const testDosage = medicines[0]?.dosage || "5mg";
      const testTimeSlot = medicines[0]?.timeOfDay[0] || "morning";
      const { langCode, speechText } = getLocalizedReminder(
        activeProfile?.language,
        activeProfile.name,
        testMedName,
        testDosage,
        testTimeSlot
      );

      speakTextWithVoice(
        speechText,
        langCode,
        activeProfile?.language,
        speechRate,
        speechPitch,
        undefined,
        () => setIsPlaying(null),
        () => setIsPlaying(null)
      );
    }
  };

  const triggerSimulation = () => {
    const pendingDoses = todayDoses.filter(d => d.status === "pending");
    let target = todayDoses[0];

    if (pendingDoses.length > 0) {
      if (typeof window !== "undefined" && window.crypto) {
        const randomArray = new Uint32Array(1);
        window.crypto.getRandomValues(randomArray);
        target = pendingDoses[randomArray[0] % pendingDoses.length];
      } else {
        target = pendingDoses[0];
      }
    }

    if (!target) {
      alert("Please log at least one medicine first!");
      return;
    }

    setActiveAlert({
      medicineId: target.medicineId,
      name: target.name,
      dosage: target.dosage,
      timeSlot: target.timeSlot,
      notes: target.notes,
      exactTime: target.exactTime,
    });
    setIsAlertVisible(true);

    if (!isAudioMuted && typeof window !== "undefined" && "speechSynthesis" in window) {
      const { langCode, speechText } = getLocalizedReminder(
        activeProfile?.language,
        activeProfile.name,
        target.name,
        target.dosage,
        target.timeSlot
      );

      speakTextWithVoice(
        speechText,
        langCode,
        activeProfile?.language,
        speechRate,
        speechPitch
      );
    }
  };

  const handleAlertTaken = () => {
    if (activeAlert) {
      markAsTaken(activeAlert.medicineId, currentDate, activeAlert.timeSlot);
      setIsAlertVisible(false);

      if (!isAudioMuted && typeof window !== "undefined" && "speechSynthesis" in window) {
        const { langCode } = getLocalizedReminder(
          activeProfile?.language,
          activeProfile.name,
          activeAlert.name,
          activeAlert.dosage,
          activeAlert.timeSlot
        );

        const feedbackText = getLocalizedFeedback(activeProfile?.language, activeProfile.name, "taken");

        speakTextWithVoice(
          feedbackText,
          langCode,
          activeProfile?.language,
          speechRate
        );
      }

      setActiveAlert(null);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 py-8 sm:px-6 lg:px-8 flex-1 w-full space-y-6 animate-fade-in">

      {/* Page Header */}
      <div className="border-b border-slate-200 dark:border-dark-border pb-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold text-teal-800 bg-teal-100/60 border border-teal-200 dark:text-teal-highlight dark:bg-teal-primary/20 dark:border-teal-primary/30 px-3 py-1 rounded-full uppercase tracking-wider">
              Adherence Cues
            </span>
            <span className="inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-400 dark:border-emerald-800/60">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-ping"></span>
              Voice Reminders Active
            </span>
          </div>
          <h1 className="text-3xl font-black text-slate-900 dark:text-white tracking-tight mt-1.5">Voice Companion Reminders</h1>
          <p className="text-slate-850 dark:text-dark-text-secondary text-xs mt-0.5">Custom text-to-speech loops built for elder visual support and scheduling compliance.</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">

        {/* Left Side (8 cols) */}
        <div className="lg:col-span-8 space-y-6">

          {/* Voice engine settings */}
          <div className="bg-white dark:bg-dark-card-primary border border-slate-200 dark:border-dark-border rounded-2xl p-6 shadow-xs space-y-5">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-slate-800 dark:text-white flex items-center gap-1.5">
                <Settings className="h-5 w-5 text-teal-700 dark:text-teal-primary" />
                Voice Synthesizer Calibration
              </h2>
              {isPlaying && (
                <div className="flex items-end gap-0.5 h-4 shrink-0" title="Audio Synthesis Outputting">
                  <span className="w-0.75 bg-teal-700 dark:bg-teal-primary h-2 animate-[bounce_0.8s_infinite_100ms] rounded-full"></span>
                  <span className="w-0.75 bg-teal-500 dark:bg-teal-highlight h-4 animate-[bounce_0.8s_infinite_200ms] rounded-full"></span>
                  <span className="w-0.75 bg-sky-500 h-3 animate-[bounce_0.8s_infinite_300ms] rounded-full"></span>
                  <span className="w-0.75 bg-emerald-500 h-1 animate-[bounce_0.8s_infinite_400ms] rounded-full"></span>
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-4 gap-6 pt-2">
              {/* Rate */}
              <div className="space-y-2">
                <label className="block text-xs font-bold text-slate-850 dark:text-dark-text-secondary uppercase">Spoken Pace (Speed)</label>
                <div className="flex items-center gap-3">
                  <input
                    suppressHydrationWarning
                    type="range"
                    min="0.5"
                    max="1.5"
                    step="0.05"
                    value={speechRate}
                    onChange={(e) => setSpeechRate(parseFloat(e.target.value))}
                    className="w-full h-1.5 bg-slate-200 dark:bg-dark-bg-secondary rounded-lg appearance-none cursor-pointer accent-teal-600 dark:accent-teal-primary"
                  />
                  <span className="text-xs font-bold text-slate-900 dark:text-white w-10 text-right">{Math.round(speechRate * 100)}%</span>
                </div>
                <p className="text-[10px] text-slate-700 dark:text-dark-text-muted leading-normal">Configured for elder comprehension.</p>
              </div>

              {/* Pitch */}
              <div className="space-y-2">
                <label className="block text-xs font-bold text-slate-850 dark:text-dark-text-secondary uppercase">Speaker Frequency (Pitch)</label>
                <div className="flex items-center gap-3">
                  <input
                    suppressHydrationWarning
                    type="range"
                    min="0.7"
                    max="1.3"
                    step="0.05"
                    value={speechPitch}
                    onChange={(e) => setSpeechPitch(parseFloat(e.target.value))}
                    className="w-full h-1.5 bg-slate-200 dark:bg-dark-bg-secondary rounded-lg appearance-none cursor-pointer accent-teal-600 dark:accent-teal-primary"
                  />
                  <span className="text-xs font-bold text-slate-900 dark:text-white w-10 text-right">{Math.round(speechPitch * 100)}%</span>
                </div>
                <p className="text-[10px] text-slate-700 dark:text-dark-text-muted leading-normal">Calibrated for friendly tone ranges.</p>
              </div>

              {/* Language Selector */}
              <div className="space-y-2">
                <label htmlFor="rem-lang" className="block text-xs font-bold text-slate-855 dark:text-dark-text-secondary uppercase">Reminder Language</label>
                <select
                  id="rem-lang"
                  value={activeProfile.language || "English"}
                  onChange={(e) => {
                    updateProfile(activeProfile.id, { language: e.target.value });
                  }}
                  className="w-full text-xs font-semibold text-slate-800 dark:text-white border border-slate-300 dark:border-dark-border rounded-xl p-2.5 bg-white dark:bg-dark-bg-secondary focus:outline-hidden focus:border-teal-500 dark:focus:border-teal-primary"
                >
                  <option value="English">English</option>
                  <option value="Hindi">Hindi</option>
                  <option value="Tamil">Tamil</option>
                  <option value="Telugu">Telugu</option>
                  <option value="Kannada">Kannada</option>
                  <option value="Malayalam">Malayalam</option>
                  <option value="Marathi">Marathi</option>
                  <option value="Bengali">Bengali</option>
                  <option value="Spanish">Spanish</option>
                  <option value="French">French</option>
                </select>
                <p className="text-[10px] text-slate-700 dark:text-dark-text-muted leading-normal">Updates target speech synthesis voice.</p>
              </div>

              {/* Test button */}
              <div className="flex items-end">
                <button
                  suppressHydrationWarning
                  onClick={playGeneralTest}
                  disabled={isPlaying !== null}
                  className="w-full py-2.5 px-4 border border-slate-300 dark:border-dark-border text-xs font-bold text-slate-800 dark:text-white bg-slate-55 dark:bg-dark-card-secondary hover:bg-slate-100 dark:hover:bg-dark-card-nested rounded-xl transition-all flex items-center justify-center gap-1.5 shadow-2xs cursor-pointer"
                >
                  <Volume2 className="h-4 w-4 text-teal-700 dark:text-teal-primary" />
                  <span>Test Voice</span>
                </button>
              </div>
            </div>

            {/* Live Preview Panel */}
            <div className="mt-6 border-t border-slate-100 dark:border-dark-border pt-5 space-y-4">
              <h3 className="text-xs font-black text-slate-900 dark:text-white uppercase tracking-wider">Live Synthesizer Preview</h3>
              <div className="bg-slate-55 dark:bg-dark-bg-secondary border border-slate-200 dark:border-dark-border rounded-xl p-4 grid grid-cols-1 md:grid-cols-2 gap-4 animate-fade-in">
                <div className="space-y-2">
                  <div className="flex justify-between text-xs">
                    <span className="font-bold text-slate-855 dark:text-dark-text-secondary">Selected Language:</span>
                    <span className="font-black text-slate-900 dark:text-white capitalize">{activeProfile.language || "English"}</span>
                  </div>
                  <div className="flex justify-between text-xs">
                    <span className="font-bold text-slate-855 dark:text-dark-text-secondary">Detected Browser Voice:</span>
                    <span className="font-black text-teal-700 dark:text-teal-highlight truncate max-w-[200px]" title={detectedVoiceName}>
                      {detectedVoiceName}
                    </span>
                  </div>
                </div>
                <div className="bg-white dark:bg-dark-card-primary border border-slate-200 dark:border-dark-border p-3.5 rounded-lg text-[11px] text-slate-800 dark:text-dark-text-body italic leading-relaxed space-y-1">
                  <span className="block text-[9px] font-bold text-slate-805 dark:text-dark-text-muted uppercase not-italic">Reminder Text Preview</span>
                  <p>"{previewText}"</p>
                </div>
              </div>
            </div>
          </div>

          {/* Today's Schedule Announcers */}
          <div className="bg-white dark:bg-dark-card-primary border border-slate-200 dark:border-dark-border rounded-2xl p-6 shadow-xs space-y-4">
            <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
              <Clock className="h-5 w-5 text-teal-700 dark:text-teal-primary" />
              Medication Announcement Deck
            </h2>

            {todayDoses.length === 0 ? (
              <div className="text-center py-10 text-slate-800 dark:text-dark-text-muted italic text-xs">
                No medications configured on the current schedule for {activeProfile.name}.
              </div>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-dark-border">
                {todayDoses.map((dose) => {
                  const uniqKey = dose.reminderTimeId;
                  const isCurrentPlaying = isPlaying === uniqKey;
                  return (
                    <div key={uniqKey} className="py-4 flex items-center justify-between gap-4 first:pt-0 last:pb-0 hover:bg-slate-55/50 dark:hover:bg-dark-card-secondary/50 rounded-xl transition-colors px-2">
                      <div className="flex items-start gap-3">
                        <div className="w-10 h-10 rounded-xl bg-teal-50 dark:bg-dark-card-nested text-teal-700 dark:text-teal-primary flex items-center justify-center shrink-0 border border-teal-100 dark:border-dark-border">
                          <Pill className="h-5 w-5" />
                        </div>
                        <div>
                          <h4 className="text-sm font-bold text-slate-900 dark:text-white">{dose.name}</h4>
                          <p className="text-xs text-slate-805 dark:text-dark-text-secondary font-medium capitalize">
                            {dose.timeSlot} Routine • {dose.dosage} at {formatTime12h(dose.exactTime)}
                          </p>
                          {dose.notes && <p className="text-[10px] text-slate-700 dark:text-teal-highlight italic mt-0.5">★ Direction: {dose.notes}</p>}
                        </div>
                      </div>

                      <div className="flex gap-2 shrink-0">
                        <button
                          suppressHydrationWarning
                          onClick={() => playVoiceReminder(dose.name, dose.dosage, dose.timeSlot, uniqKey)}
                          disabled={isPlaying !== null && !isCurrentPlaying}
                          className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold transition-all duration-200 border cursor-pointer ${isCurrentPlaying
                            ? "bg-teal-650 dark:bg-teal-primary text-white border-teal-655 dark:border-teal-primary shadow-xs animate-pulse"
                            : "bg-teal-55 dark:bg-dark-card-secondary text-teal-700 dark:text-teal-highlight hover:bg-teal-100 dark:hover:bg-dark-card-nested border-teal-200 dark:border-dark-border"
                            }`}
                        >
                          <Volume2 className="h-3.5 w-3.5" />
                          <span>{isCurrentPlaying ? "Speaking..." : "Announce"}</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Right Side (4 cols) */}
        <div className="lg:col-span-4 space-y-6">

          {/* Simulation launcher */}
          <div className="bg-slate-900 dark:bg-dark-card-primary text-white rounded-2xl p-6 shadow-md border border-slate-800 dark:border-dark-border space-y-4">
            <div className="w-10 h-10 rounded-xl bg-teal-800 dark:bg-dark-card-secondary text-teal-455 dark:text-teal-primary border dark:border-dark-border flex items-center justify-center">
              <Megaphone className="h-5 w-5 animate-pulse" />
            </div>
            <div className="space-y-1">
              <h3 className="text-base font-bold text-white">Manual Alert Simulator</h3>
              <p className="text-xs text-slate-300 dark:text-dark-text-secondary leading-relaxed">
                Manually trigger a local popup alert to preview how the care engine speaks details out loud in real time.
              </p>
            </div>

            <div className="pt-2">
              <button
                suppressHydrationWarning
                onClick={triggerSimulation}
                className="w-full py-3 px-4 text-xs font-bold text-slate-955 dark:text-white bg-teal-400 dark:bg-teal-primary hover:bg-teal-350 dark:hover:bg-teal-secondary rounded-xl transition-all flex items-center justify-center gap-1.5 shadow-md shadow-teal-550/10 hover:scale-[1.02] cursor-pointer"
              >
                <BellRing className="h-4 w-4 text-slate-955 dark:text-white animate-bounce" />
                <span>Trigger Manual Simulation</span>
              </button>
            </div>

            <div className="flex items-center justify-between border-t border-slate-800 dark:border-dark-border pt-4 text-xs text-slate-300 dark:text-dark-text-muted">
              <span>Speech Voice Output</span>
              <button
                suppressHydrationWarning
                onClick={() => setIsAudioMuted(!isAudioMuted)}
                className="text-teal-400 dark:text-teal-highlight hover:text-teal-300 font-bold hover:underline cursor-pointer"
              >
                {isAudioMuted ? "Unmute Spoken Cues" : "Mute Spoken Cues"}
              </button>
            </div>
          </div>

          {/* Active notification card */}
          {isAlertVisible && activeAlert && (
            <div className="bg-white dark:bg-dark-card-primary border-2 border-red-500 rounded-2xl p-6 shadow-xl space-y-4 animate-bounce relative overflow-hidden">
              <div className="absolute top-0 right-0 w-2 h-full bg-red-500"></div>

              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-full bg-red-50 text-red-655 dark:bg-rose-950/40 dark:text-rose-400 flex items-center justify-center shrink-0 border border-red-100 dark:border-rose-900/50">
                  <BellRing className="h-5 w-5 text-red-500 dark:text-rose-400 animate-pulse" />
                </div>
                <div className="space-y-1">
                  <span className="text-[10px] bg-red-100 dark:bg-rose-950/50 text-red-800 dark:text-rose-300 border border-transparent dark:border-rose-900/50 font-bold px-2.5 py-0.5 rounded-md uppercase tracking-wide">
                    REMINDER DUE NOW
                  </span>

                  <h4 className="text-sm font-bold text-slate-900 dark:text-white pt-2">
                    {activeProfile.name}, your medication is due now.
                  </h4>

                  <div className="bg-slate-55 dark:bg-dark-bg-secondary p-3 rounded-xl border border-slate-200 dark:border-dark-border text-xs text-slate-900 dark:text-dark-text-body mt-2 space-y-1">
                    <p>💊 <strong className="text-slate-950 dark:text-white">{activeAlert.name}</strong> • {activeAlert.dosage}</p>
                    <p>🕒 Scheduled Slot: <span className="capitalize font-bold text-slate-950 dark:text-white">{activeAlert.timeSlot} routine</span> ({formatTime12h(activeAlert.exactTime)})</p>
                    {activeAlert.notes && <p className="italic text-slate-700 dark:text-teal-highlight text-[10px] pt-1">★ Note: {activeAlert.notes}</p>}
                  </div>
                </div>
              </div>

              <div className="flex gap-2 pt-2 border-t border-slate-100 dark:border-dark-border">
                <button
                  suppressHydrationWarning
                  onClick={handleAlertTaken}
                  className="flex-1 py-2 px-3 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg shadow-sm transition-colors flex items-center justify-center gap-1 cursor-pointer"
                >
                  <Check className="h-3.5 w-3.5" />
                  <span>Mark as Taken</span>
                </button>
                <button
                  suppressHydrationWarning
                  onClick={() => setIsAlertVisible(false)}
                  className="py-2 px-3 text-xs font-bold text-slate-700 dark:text-dark-text-body bg-slate-100 dark:bg-dark-card-secondary hover:bg-slate-200 dark:hover:bg-dark-card-nested rounded-lg transition-colors border border-slate-200 dark:border-dark-border cursor-pointer"
                >
                  Snooze
                </button>
              </div>
            </div>
          )}

          {/* Guide box */}
          <div className="bg-teal-50 dark:bg-dark-card-primary border border-teal-150 dark:border-dark-border rounded-2xl p-4 flex gap-3 text-teal-950 dark:text-dark-text-secondary">
            <HelpCircle className="h-5 w-5 text-teal-600 dark:text-teal-primary shrink-0 mt-0.5" />
            <div className="text-xs space-y-1">
              <h4 className="font-bold text-slate-900 dark:text-white">Presentation Tip</h4>
              <p className="leading-relaxed">
                Use the synthesizer calibration sliders to demonstrate voice speeds and pitch adjustments suitable for geriatric users with hearing impairments.
              </p>
            </div>
          </div>

        </div>

      </div>

    </div>
  );
}
