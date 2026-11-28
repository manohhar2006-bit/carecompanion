# CareCompanion AI — Project Summary

> **An AI-powered elder care and medication adherence platform bridging elderly patients and remote caregivers through vision AI, multi-lingual voice reminders, and automated clinical summaries.**

---

## 1. Project Overview

CareCompanion AI is an intelligent healthcare companion designed specifically to address the challenge of medication non-adherence among elderly patients living independently or away from their primary caregivers. 

By removing traditional barriers—such as typing on smartphones, reading tiny medicine labels, and remembering multi-drug schedules—the platform provides an end-to-end autonomous pipeline:
1. **Prescription Ingestion:** Computer vision (Gemini 2.5 Flash) digitizes handwritten or printed doctor prescriptions into structured schedules.
2. **Proactive Voice Alerts:** Web Speech Synthesis speaks aloud personalized reminders in 10+ local and global languages at exact scheduled times.
3. **Escalation & Monitoring:** Unacknowledged doses automatically escalate to the caregiver dashboard.
4. **Clinical Intelligence:** AI-driven consultation transcription, health pattern insights, and printable pre-visit doctor reports streamline the care continuum.

---

## 2. System Architecture

```mermaid
flowchart TD
    subgraph Client["Client Tier (Next.js 16 App Router + React 19)"]
        UI["UI Pages (/dashboard, /upload, /caregiver, /consultation, /report)"]
        State["React AppContext (localStorage persistence)"]
        Engine["ReminderEngine (Background Timer Daemon)"]
        SpeechOut["Web Speech Synthesis (Multi-lingual Voice TTS)"]
        SpeechIn["Web Speech Recognition (STT Live Dictation)"]
    end

    subgraph Server["Serverless Backend Tier (Next.js API Routes)"]
        PRoute["/api/parse-prescription"]
        CRoute["/api/summarize-consultation"]
        HRoute["/api/health-insights"]
    end

    subgraph AI["External AI Tier"]
        Gemini["Google Gemini 2.5 Flash API (gemini-2.5-flash)"]
    end

    UI --> State
    State <--> Engine
    Engine --> SpeechOut
    UI --> SpeechIn

    UI --> PRoute
    UI --> CRoute
    UI --> HRoute

    PRoute -->|JSON-constrained Vision Prompt| Gemini
    CRoute -->|JSON-constrained Clinical Prompt| Gemini
    HRoute -->|JSON-constrained Trend Prompt| Gemini
```

### Architectural Principles
- **Zero API Key Exposure:** All interactions with Google Gemini run exclusively inside serverless API routes (`/api/*`), ensuring secret keys remain shielded from the client browser.
- **Strict Schema Adherence:** Every Gemini request enforces `response_mime_type: "application/json"` with schema-driven prompting, eliminating fragile regex parsing and markdown code-block stripping.
- **Browser-Native Capabilities:** Zero third-party audio/speech SDK dependencies; uses the HTML5 Web Speech API (`SpeechSynthesis` and `webkitSpeechRecognition`) for low-latency, zero-cost voice interactions.
- **Lightweight State Management:** Centralized React Context (`AppContext.tsx`) provides reactive state across all routes with automatic sync to `localStorage` and fallback UUID generators.

---

## 3. Technology Stack

| Category | Technology | Version / Details | Purpose |
|---|---|---|---|
| **Framework** | Next.js (App Router) | `16.2.9` | Server-rendered frontend and serverless API endpoints |
| **UI Library** | React | `19.2.4` | Component architecture and state management |
| **Styling** | Tailwind CSS | `v4` (`@tailwindcss/postcss`) | Responsive, accessible, elderly-friendly design system |
| **Icons** | Lucide React | `^1.21.0` | Accessible clinical and status iconography |
| **AI / LLM** | Google Gemini 2.5 Flash | `gemini-2.5-flash` | Multimodal OCR, transcript summarization, and clinical decision support |
| **Speech (Output)** | Web Speech Synthesis API | Native Web API | Browser-based multi-lingual text-to-speech voice reminders |
| **Speech (Input)** | Web Speech Recognition API | Native Web API | Real-time speech-to-text recording of doctor visits |
| **Language** | TypeScript | `^5` | Strict static typing for all clinical entities |
| **Port Orchestrator** | Custom Node.js Script | `scripts/dev.js` | Cross-platform port conflict killer and auto-browser launcher |

---

## 4. Key Application Modules & Features

### 4.1. AI Prescription Scanner (`/upload`)
- **Capabilities:**
  - Accepts image uploads (JPEG, PNG, camera captures) or seeded mock samples.
  - Passes base64 image data to `/api/parse-prescription`.
  - Gemini Vision extracts: medicine name, strength/dosage, frequency (daily, bid, etc.), time-of-day slots, exact recommended 24-hour reminder times, duration (days), and special dietary instructions (e.g., "take after meals").
- **Verification UI:**
  - Displays original OCR extractions alongside editable fields so patients or caregivers can verify dosages and tweak reminder times before committing.
  - Commits new medicines directly to the patient's active medication list.

### 4.2. Multi-lingual Voice Reminder Engine (`components/ReminderEngine.tsx` & `/reminders`)
- **Real-Time Background Polling:**
  - An active timer monitors the schedule against the system clock (`HH:MM`).
  - Upon time match, it triggers an audible voice alert and displays the `ReminderModal` overlay.
- **Multi-Lingual Natural TTS:**
  - Automatically identifies system female voices (`Google US English`, `Microsoft Zira`, `Samantha`, etc.) for friendly tone.
  - Supported languages:
    - **English** (`en-US`)
    - **Hindi** (`hi-IN`)
    - **Tamil** (`ta-IN`)
    - **Telugu** (`te-IN`)
    - **Kannada** (`kn-IN`)
    - **Malayalam** (`ml-IN`)
    - **Marathi** (`mr-IN`)
    - **Bengali** (`bn-IN`)
    - **Spanish** (`es-ES`)
    - **French** (`fr-FR`)
- **Three-Tier Escalation Protocol:**
  - **Trigger 1:** Initial friendly alert + popup modal.
  - **Trigger 2 (after 5 min / 1 min in demo mode):** Second reminder if unacknowledged or snoozed.
  - **Trigger 3 (after 10 min / 2 min in demo mode):** Final reminder attempt.
  - **Escalation Threshold:** If ignored after 3 attempts, marked as **Missed** in the daily log and dispatches a **Caregiver Alert**.
- **Interactive Popup Modal (`components/ReminderModal.tsx`):**
  - "Take Medicine" button: logs dose as taken, plays localized audio confirmation, and closes modal.
  - "Snooze" button: reschedules for the next interval and plays audible confirmation.

### 4.3. Patient Daily Routine Dashboard (`/dashboard`)
- **Visual Routine Timeline:**
  - Doses organized by time of day: Morning (06:00–11:59), Afternoon (12:00–16:59), Evening (17:00–19:59), Night (20:00–23:59).
  - Quick action buttons: **Taken**, **Missed**, and **Reset**.
- **Demonstration Tools:**
  - **Fast Demo Mode Toggle:** Compresses 5-minute reminder intervals down to 60 seconds for fast evaluation.
  - **Instant Voice Test:** One-click simulation of any medicine reminder voice prompt.
  - **Adherence Progress Ring:** Displays percentage and completed count for the current day.

### 4.4. Caregiver Command Center (`/caregiver`)
- **Remote Visibility:**
  - Live adherence statistics (overall adherence percentage, doses taken vs missed).
  - Urgent escalation banners for missed doses with one-click clear.
- **Symptom Tracker:**
  - Caregivers or patients log daily symptoms with severity ratings (**Mild**, **Moderate**, **Severe**) and notes.
- **AI Health Insights Engine:**
  - Analyzes adherence trends and recent symptom logs via `/api/health-insights`.
  - Returns calculated risk level (`none`, `low`, `moderate`, `high`), clinical summary, and actionable advice (e.g. recommend clinic appointment).
- **Care Plan Manager:**
  - View and edit patient medical conditions, physician details, emergency precautions, and follow-up consultation dates.

### 4.5. Doctor Consultation Summarizer (`/consultation`)
- **Live Voice Dictation:**
  - Uses browser `SpeechRecognition` / `webkitSpeechRecognition` to transcribe doctor-patient discussions in real time.
- **Clinical AI Extraction via `/api/summarize-consultation`:**
  - Analyzes raw transcript using Gemini 2.5 Flash.
  - Outputs structured data:
    - **Diagnosis / Condition discussed**
    - **Medicines Mentioned**
    - **Specific Patient Instructions (dietary, lifestyle)**
    - **Action Items**
    - **Clinical Risk Level** (Low / Medium / High)
    - **Follow-up Appointment Date**
    - **Executive Summary**
  - Allows saving directly to the patient's longitudinal health record.

### 4.6. Pre-Visit Clinical Doctor Report (`/report`)
- **Single-Page Printable Summary:**
  - Aggregates patient demographics, primary diagnoses, and caregiver contacts.
  - Calculates longitudinal medication adherence rates.
  - Tabulates missed doses log and recent symptom entries.
  - Embeds previous doctor consultation summaries.
  - Interactive fields for physician clinical notes, dosage adjustments, and digital signature.
  - Optimized for print (`@media print` rules hide navigational headers and controls).

### 4.7. Multi-Patient Management (`/patients`)
- Enables a single caregiver to monitor multiple dependents.
- Includes pre-seeded profiles:
  - **Mr. Ramesh (72, Hypertension & BP)**
  - **Mrs. Kamla (68, Type-2 Diabetes Mellitus)**
- Supports registering new profiles with custom languages, reminder styles (`voice`, `popup`, `both`), and clinical notes.

---

## 5. API Reference

### 5.1. `POST /api/parse-prescription`
- **Purpose:** Extracts structured medication schedules from an image.
- **Input:**
  ```json
  {
    "imageBase64": "string",
    "mediaType": "image/jpeg"
  }
  ```
- **Output:**
  ```json
  {
    "meds": [
      {
        "id": "ext-med-...",
        "name": "Amlodipine",
        "dosage": "5mg",
        "frequency": "Daily",
        "timeOfDay": ["morning"],
        "exactTime": "08:00",
        "duration": 30,
        "notes": "Take after breakfast",
        "reminderStatus": "Scheduled",
        "originalOcrData": { ... }
      }
    ]
  }
  ```

### 5.2. `POST /api/summarize-consultation`
- **Purpose:** Transforms a raw consultation audio transcript into a structured clinical summary.
- **Input:**
  ```json
  {
    "transcript": "string (min 10 characters)",
    "patientId": "string"
  }
  ```
- **Output:**
  ```json
  {
    "diagnosis": "string",
    "medicinesMentioned": ["string"],
    "instructions": "string",
    "actionItems": ["string"],
    "riskLevel": "Low | Medium | High",
    "followUpDate": "string",
    "summary": "string",
    "originalTranscript": "string",
    "patientId": "string"
  }
  ```

### 5.3. `POST /api/health-insights`
- **Purpose:** Clinical decision-support analysis of adherence and symptom patterns.
- **Input:**
  ```json
  {
    "patientName": "string",
    "symptomLogs": [...],
    "missedDoseCount": 2,
    "takenDoseCount": 14
  }
  ```
- **Output:**
  ```json
  {
    "insight": {
      "riskLevel": "none | low | moderate | high",
      "summary": "string",
      "recommendation": "string"
    }
  }
  ```

---

## 6. Data Models (`context/AppContext.tsx`)

| Interface | Key Fields | Purpose |
|---|---|---|
| `PatientProfile` | `id`, `name`, `age`, `gender`, `condition`, `caregiverName`, `language`, `reminderStyle`, `doctorName`, `clinicName`, `precautions`, `followUpDate` | Core patient demographic and clinical metadata |
| `Medicine` | `id`, `patientId`, `name`, `dosage`, `frequency`, `timeOfDay`, `exactTime`, `reminderTimes[]`, `duration`, `startDate`, `notes`, `active` | Individual medication prescription and reminder schedule |
| `ReminderTime` | `id`, `timeSlot`, `time` (`HH:MM`) | Granular time-of-day trigger configurations |
| `TrackingLog` | `id`, `patientId`, `date`, `medicineId`, `timeSlot`, `status` (`taken` \| `missed` \| `pending`), `timestamp` | Daily dose adherence records |
| `SymptomLog` | `id`, `patientId`, `date`, `severity` (`mild` \| `moderate` \| `severe`), `notes` | Patient- or caregiver-reported symptoms |
| `ActiveReminder` | `id`, `medicineId`, `triggerCount` (1–3), `scheduledTime`, `nextTriggerTime`, `status` (`active` \| `snoozed` \| `taken` \| `missed`) | State of an active reminder modal and escalation countdown |
| `CaregiverAlert` | `id`, `patientId`, `message`, `timestamp`, `date`, `medicineId`, `exactTime` | Escalated alert displayed on caregiver dashboard |
| `ConsultationSummary` | `id`, `patientId`, `transcript`, `summary`, `createdAt` | Longitudinal doctor consultation records |

---

## 7. Project Directory Structure

```
care ai/
├── app/
│   ├── layout.tsx                    # Root layout, theme injection, global providers
│   ├── globals.css                   # Global styles & Tailwind CSS v4 directives
│   ├── page.tsx                      # Landing page with 3D parallax hero & feature guides
│   ├── dashboard/page.tsx            # Patient daily medicine timeline & adherence ring
│   ├── upload/page.tsx               # Prescription OCR scanning & schedule setup
│   ├── add-medicine/page.tsx         # Manual medicine entry & slot scheduling
│   ├── reminders/page.tsx            # Voice reminder settings, voice picker & audio simulator
│   ├── caregiver/page.tsx            # Caregiver monitoring, alerts & symptom logging
│   ├── report/page.tsx               # Printable one-page clinical doctor report
│   ├── consultation/page.tsx         # Live speech-to-text doctor visit summarizer
│   ├── patients/page.tsx             # Multi-patient profile manager & switcher
│   └── api/
│       ├── parse-prescription/route.ts       # Gemini 2.5 Flash Vision OCR endpoint
│       ├── summarize-consultation/route.ts   # Gemini consultation NLP summarizer
│       └── health-insights/route.ts          # Gemini adherence pattern analysis
├── components/
│   ├── Navbar.tsx                    # Responsive navigation, theme toggle & patient badge
│   ├── Footer.tsx                    # Footer component with links & platform details
│   ├── ReminderEngine.tsx            # Background audio daemon, multi-language speech logic
│   └── ReminderModal.tsx             # Fullscreen alert modal with Taken/Snooze controls
├── context/
│   └── AppContext.tsx                # Central state store, CRUD handlers, local persistence
├── public/                           # Static assets, SVG icons, and diagrams
├── scripts/
│   └── dev.js                        # Dev script handling port 3000 conflicts automatically
├── .env.local                        # Environment variables (GEMINI_API_KEY)
├── next.config.ts                    # Next.js configuration
├── package.json                      # Dependencies and npm scripts
├── tsconfig.json                     # TypeScript compiler configuration
└── README.md                         # Project documentation
```

---

## 8. Current Implementation Status

| Feature | Status | Implementation Details |
|---|---|---|
| **Prescription OCR** | Complete (Real) | Direct serverless call to Google Gemini 2.5 Flash Vision |
| **Voice Reminder Engine** | Complete (Real) | HTML5 SpeechSynthesis with multi-language phrasing & voice fallbacks |
| **Consultation Summarizer** | Complete (Real) | Web Speech Recognition STT + Gemini 2.5 Flash JSON extraction |
| **Health Insights** | Complete (Real) | Gemini 2.5 Flash pattern assessment on logs |
| **Caregiver Escalation** | In-App (Simulated) | 3-stage escalation triggers visual alerts on dashboard; no SMS/Twilio yet |
| **Data Persistence** | Single-Device (Local) | Persistent `localStorage` sync via `AppContext.tsx` |
| **Multi-Patient Profiles** | Complete (Real) | Full CRUD for multiple patients with active profile switching |
| **Printable Doctor Report** | Complete (Real) | Formatted report with print stylesheets, signature lines, and metrics |

---

## 9. Future Roadmap

1. **Remote Notification Channels:** Integration with Twilio SMS and WhatsApp Business API for instant external caregiver push notifications.
2. **Personalized Familiar Voice Clones:** Enabling family members to record short reminder clips (e.g. grandchild's voice) played during alerts.
3. **Cloud Database & Multi-Device Sync:** Migration from `localStorage` to Supabase / Firebase with row-level security.
4. **Clinical Drug-Drug Interaction Safety:** Real-time checking against medical pharmacology databases (e.g., RxNorm, OpenFDA) before saving newly parsed prescriptions.
5. **Smart Pill-Dispenser IoT Integration:** Hardware webhook compatibility with smart pillboxes.

