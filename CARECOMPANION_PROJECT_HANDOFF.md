# CARECOMPANION AI — COMPLETE TECHNICAL PROJECT HANDOFF DOCUMENT
**Hackathon:** India Runs on Voice (Scaler × Wispr Flow) — Round 2  
**Role:** Senior Software Architect, Full-Stack Developer, and Technical Project Auditor  
**Date of Audit:** November 27, 2026  
**Repository Working Directory:** `c:\Users\manoh\Desktop\companion ai`  
**Current Baseline Version:** `0.1.0` (Next.js 16.2.9, React 19.2.4, TypeScript 5)

---

## TABLE OF CONTENTS
1. [Section 1: Project Overview](#section-1-project-overview)
2. [Section 2: Complete Project Structure](#section-2-complete-project-structure)
3. [Section 3: Page-by-Page Functionality](#section-3-page-by-page-functionality)
4. [Section 4: Central State Management](#section-4-central-state-management)
5. [Section 5: Voice System Audit](#section-5-voice-system-audit)
6. [Section 6: Reminder Engine Audit](#section-6-reminder-engine-audit)
7. [Section 7: Backend API Audit](#section-7-backend-api-audit)
8. [Section 8: Complete User Flows](#section-8-complete-user-flows)
9. [Section 9: Hackathon Requirements Audit](#section-9-hackathon-requirements-audit)
10. [Section 10: Remaining Development Tasks](#section-10-remaining-development-tasks)
11. [Section 11: Bugs and Technical Risks](#section-11-bugs-and-technical-risks)
12. [Section 12: Commands and Local Execution](#section-12-commands-and-local-execution)
13. [Section 13: Important File Reference Index](#section-13-important-file-reference-index)
14. [Section 14: Final Project Status](#section-14-final-project-status)

---

# SECTION 1: PROJECT OVERVIEW

### 1.1 Project Name and Purpose
- **Project Name:** CareCompanion AI
- **Primary Purpose:** An intelligent assistive healthcare platform bridging elderly patients and remote caregivers through vision AI prescription digitization, proactive multi-lingual voice reminders, unattended escalation tracking, and automated clinical summaries.

### 1.2 Problem Being Addressed
Elderly individuals managing multiple chronic conditions (hypertension, diabetes, cardiovascular disease) frequently struggle with complex dosing schedules, illegible handwritten prescriptions, tiny medicine bottle labels, and cognitive or visual fatigue. Traditional smartphone apps rely on dense text interfaces, typing, and silent push notifications that elderly users easily miss or dismiss. When doses are missed, remote family members or caregivers are unaware until health deteriorates, causing preventable hospital readmissions and high caregiver stress.

### 1.3 Target Users and Main Personas
1. **Elderly Patients (e.g., Mr. Ramesh, 72, Hypertension; Mrs. Kamla, 68, Type-2 Diabetes):**
   - Need hands-free, high-legibility, spoken alerts in their native language (English, Hindi, Tamil, etc.).
   - Cannot navigate intricate settings menus; benefit from natural voice prompts and high-contrast, oversized interactive controls.
2. **Remote Family Caregivers (e.g., Anil, Priya):**
   - Adult children living in different cities or away during work hours.
   - Require real-time visibility into daily dose adherence, automatic alerts when a dose is missed, and a symptom tracker.
3. **Attending Physicians / Clinicians (e.g., Dr. Sarah Alcott):**
   - Need concise, longitudinal adherence charts and symptom diaries during pre-visit appointments without sifting through disorganized pillboxes.

### 1.4 Core Features
- **Prescription Vision OCR (`/upload`):** Upload handwritten/printed prescription photos to extract structured schedules using Google Gemini 2.5 Flash Vision.
- **Proactive Voice Reminder Engine (`ReminderEngine.tsx` & `ReminderModal.tsx`):** Background timer daemon checking local system time against schedules, announcing reminders audibly via Web Speech Synthesis in 10 languages.
- **Three-Tier Escalation Protocol:** 1st friendly alert -> 2nd snooze alert -> 3rd final alert -> automatic marking as "Missed" and dispatching a caregiver alert.
- **Patient Routine Dashboard (`/dashboard`):** Time-of-day timeline (Morning, Afternoon, Evening, Night) with quick Taken/Miss/Undo buttons, adherence gauge, and demo testing tools.
- **Caregiver Command Center (`/caregiver`):** Adherence ring, missed dose banners, symptom diary, and Gemini-powered health pattern insights.
- **Consultation Summarizer (`/consultation`):** Web Speech Recognition STT live recording of doctor visits summarized into structured diagnoses, medicines, precautions, and action items via Gemini.
- **Printable Clinical Doctor Report (`/report`):** One-page aggregated health summary with print stylesheets, signature fields, and longitudinal compliance graphs.
- **Multi-Patient Account Portal (`/patients`):** Rapid profile creation and switching with isolated prescription states.

### 1.5 Technology Stack
- **Framework:** Next.js 16.2.9 (App Router)
- **UI Library:** React 19.2.4
- **Language:** TypeScript 5.x
- **Styling:** Tailwind CSS v4 (`@tailwindcss/postcss`) with CSS variable color definitions and dark mode support
- **Icons:** Lucide React (`^1.21.0`)
- **External AI:** Google Gemini 2.5 Flash (`gemini-2.5-flash`) via server-side direct REST API (`fetch`)
- **Voice Output (TTS):** Browser Web Speech Synthesis API (`window.speechSynthesis`, `SpeechSynthesisUtterance`)
- **Voice Input (STT):** Browser Web Speech Recognition API (`webkitSpeechRecognition` / `SpeechRecognition`)
- **State Management & Persistence:** React Context API (`AppContext.tsx`) with automatic local synchronization to `localStorage`
- **Dev Tooling:** Custom Node.js dev launcher (`scripts/dev.js`) managing port 3000 conflicts automatically

### 1.6 Frontend and Backend Architecture
- **Client Tier:** Next.js 16 Client Components (`"use client"`), single-page interactive routing, React Context, persistent background timer daemon (`ReminderEngine.tsx`), modal overlays (`ReminderModal.tsx`), and native Web Speech APIs.
- **Backend Tier:** Serverless Next.js API Routes (`/api/parse-prescription`, `/api/summarize-consultation`, `/api/health-insights`). All external AI API keys remain restricted to server environment variables; client code never handles private Gemini credentials.
- **Data Storage:** Browser `localStorage` (client-side only). No external database is currently configured.

### 1.7 AI and Voice Integration
- **AI Integration:** Direct HTTP calls from Next.js server routes to Google Generative Language REST endpoints (`v1beta/models/gemini-2.5-flash:generateContent`) with `response_mime_type: "application/json"`.
- **Voice Integration:** Native browser APIs without third-party audio SaaS fees or heavy binary SDKs. Output via `SpeechSynthesis`, input via `SpeechRecognition`.

### 1.8 Current Application Status
The application is a functional, single-device prototype with complete UI routes, working local storage persistence, functioning Web Speech TTS reminders, working Web Speech STT on the consultation page, and live Gemini API routes. However, voice interactions on the dashboard and modal currently rely on touch buttons, and API routes lack fallback mock data when keys are absent.

### 1.9 Overall User Journey
```mermaid
flowchart LR
    A["1. Select/Create Patient (/patients)"] --> B["2. Ingest Prescription (/upload or /add-medicine)"]
    B --> C["3. Review Daily Timeline (/dashboard)"]
    C --> D["4. Background Reminder Daemon (HH:MM Match)"]
    D --> E["5. Voice Alert TTS + Modal (/reminders, ReminderModal)"]
    E -->|Taken| F["6. Log Adherence in Context"]
    E -->|3x Missed| G["7. Raise Caregiver Alert (/caregiver)"]
    F --> H["8. Log Symptoms & View AI Insights (/caregiver)"]
    H --> I["9. Record Visit (/consultation) & Print Report (/report)"]
```

---

# SECTION 2: COMPLETE PROJECT STRUCTURE

### 2.1 Project Directory Tree
```
c:\Users\manoh\Desktop\companion ai\
├── app/
│   ├── add-medicine/
│   │   └── page.tsx                      # Manual medicine schedule creation & slot editor
│   ├── api/
│   │   ├── health-insights/
│   │   │   └── route.ts                  # Gemini adherence & symptom trend analysis endpoint
│   │   ├── parse-prescription/
│   │   │   └── route.ts                  # Gemini 2.5 Flash Vision OCR prescription parsing endpoint
│   │   └── summarize-consultation/
│   │       └── route.ts                  # Gemini consultation NLP clinical summarizer endpoint
│   ├── caregiver/
│   │   └── page.tsx                      # Caregiver monitoring, alerts, symptoms, care plan
│   ├── consultation/
│   │   └── page.tsx                      # Live speech-to-text doctor visit recording & AI extraction
│   ├── dashboard/
│   │   └── page.tsx                      # Patient daily schedule timeline, adherence metrics, demo panel
│   ├── patients/
│   │   └── page.tsx                      # Multi-patient profile switcher and profile creation
│   ├── reminders/
│   │   └── page.tsx                      # Voice settings calibration, audio tester & simulator
│   ├── report/
│   │   └── page.tsx                      # Printable clinical doctor report with adherence logs
│   ├── upload/
│   │   └── page.tsx                      # Prescription photo upload, OCR review, schedule confirmation
│   ├── favicon.ico                       # Platform favicon
│   ├── globals.css                       # Tailwind CSS v4 setup, dark variables, base form styles
│   ├── layout.tsx                        # Root layout, theme script, AppProvider, Navbar, Footer
│   └── page.tsx                          # Landing page with 3D parallax hero, problem/solution, features
├── components/
│   ├── Footer.tsx                        # Global footer with navigation links and clinical disclaimers
│   ├── Navbar.tsx                        # Responsive navigation header, theme toggle, active patient badge
│   ├── ReminderEngine.tsx                # Background timer daemon, Web Speech TTS, voice resolution
│   └── ReminderModal.tsx                 # Full-screen modal overlay for active reminders (Taken/Snooze)
├── context/
│   └── AppContext.tsx                    # React Context store, TypeScript interfaces, localStorage sync, migrations
├── public/
│   ├── architecture_diagram.png          # System architecture visual diagram
│   ├── file.svg                          # Default static SVG icon
│   ├── globe.svg                         # Default static SVG icon
│   ├── heartbeat.avif                    # Medical background graphic
│   ├── next.svg                          # Next.js logo
│   ├── vercel.svg                        # Vercel deployment logo
│   └── window.svg                        # Default static SVG icon
├── scripts/
│   └── dev.js                            # Cross-platform port 3000 conflict resolution & auto-open dev runner
├── .env.local                            # Local private environment variables (GEMINI_API_KEY)
├── .env.local.example                    # Template for required environment variables
├── .gitignore                            # Git exclusion rules (node_modules, .next, .env*.local)
├── AGENTS.md                             # Agent guidance (Next.js breaking convention warning)
├── CLAUDE.md                             # Direct pointer to AGENTS.md
├── eslint.config.mjs                     # ESLint flat config overriding unused vars and hook checks
├── next.config.ts                        # Next.js configuration object
├── package.json                          # Dependencies, scripts, and build configuration
├── package-lock.json                     # Locked dependency tree
├── postcss.config.mjs                    # PostCSS configuration loading @tailwindcss/postcss
├── PROJECT_SUMMARY.md                    # Project architectural summary document
├── README.md                             # Repository readme, live demo URL, getting started guide
└── tsconfig.json                         # TypeScript compiler options (bundler resolution, path aliases)
```

### 2.2 File Responsibility, Dependencies, and Implementation Status

| File Path | Primary Responsibility | Dependencies | Imported By | Implementation Status |
|---|---|---|---|---|
| `app/layout.tsx` | Injects global fonts, inline theme initialization script, providers, background daemons, header, footer | `Geist`, `AppContext`, `Navbar`, `Footer`, `ReminderEngine`, `ReminderModal` | Next.js root layout engine | Complete |
| `app/globals.css` | Imports `@import "tailwindcss"`, defines dark theme CSS variables and dark form styling overrides | Tailwind CSS v4, PostCSS | `app/layout.tsx` | Complete |
| `app/page.tsx` | Public landing page featuring 3D parallax tilt hero, ECG animations, problem/solution cards, feature cards | `lucide-react`, `next/link` | Next.js router (`/`) | Complete |
| `app/dashboard/page.tsx` | Patient daily medicine timeline, adherence percentage, judge's fast-forward demo scheduler, Taken/Miss buttons | `AppContext`, `ReminderEngine`, `lucide-react`, `next/link` | Next.js router (`/dashboard`) | Complete |
| `app/upload/page.tsx` | Prescription file upload, base64 conversion, calls `/api/parse-prescription`, editable verification table | `AppContext`, `lucide-react`, `next/navigation`, `next/link` | Next.js router (`/upload`) | Complete |
| `app/add-medicine/page.tsx` | Manual medicine schedule creator and editor supporting multiple time slots | `AppContext`, `ReminderEngine`, `lucide-react`, `next/navigation` | Next.js router (`/add-medicine`) | Complete |
| `app/reminders/page.tsx` | Speech synthesis calibration (rate, pitch, language), audio simulator, announcement deck | `AppContext`, `ReminderEngine`, `lucide-react`, `next/link` | Next.js router (`/reminders`) | Complete |
| `app/caregiver/page.tsx` | Caregiver dashboard, missed dose alerts, symptom logger, AI health insights trigger, care plan editor | `AppContext`, `ReminderEngine`, `lucide-react`, `next/link` | Next.js router (`/caregiver`) | Complete |
| `app/consultation/page.tsx` | Audio speech-to-text recording, transcript editing, calls `/api/summarize-consultation`, save summary | `AppContext`, `lucide-react`, `next/link` | Next.js router (`/consultation`) | Complete |
| `app/report/page.tsx` | One-page printable doctor report with adherence tables, missed doses, symptoms, physician notes | `AppContext`, `ReminderEngine`, `lucide-react`, `next/link` | Next.js router (`/report`) | Complete |
| `app/patients/page.tsx` | Multi-patient account list, active patient selector, new patient registration form | `AppContext`, `lucide-react`, `next/navigation` | Next.js router (`/patients`) | Complete |
| `components/Navbar.tsx` | Sticky navigation bar, active patient badge, mobile hamburger menu, light/dark theme toggle | `AppContext`, `lucide-react`, `next/link`, `next/navigation` | `app/layout.tsx` | Complete |
| `components/Footer.tsx` | Platform footer with clinic contact info, workspace links, and medical disclaimer | `lucide-react`, `next/link`, `next/navigation` | `app/layout.tsx` | Complete |
| `components/ReminderEngine.tsx` | Background polling daemon checking system clock every 1000ms, Web Speech TTS, voice resolution | `AppContext` | `app/layout.tsx`, dashboard, reminders, report, modal | Complete |
| `components/ReminderModal.tsx` | Fullscreen modal overlay triggered when reminders become active, providing Taken/Snooze touch buttons | `AppContext`, `ReminderEngine`, `lucide-react` | `app/layout.tsx` | Complete |
| `context/AppContext.tsx` | Central state management, data models, localStorage sync, self-healing duplicate ID migrations | `react` | Global context provider in `app/layout.tsx` | Complete |
| `app/api/parse-prescription/route.ts` | Serverless route receiving base64 image and querying Gemini 2.5 Flash Vision for structured medicine data | `next/server` | `app/upload/page.tsx` | Complete (Requires GEMINI_API_KEY) |
| `app/api/summarize-consultation/route.ts` | Serverless route receiving transcript and querying Gemini 2.5 Flash for structured clinical summary | `next/server` | `app/consultation/page.tsx` | Complete (Requires GEMINI_API_KEY) |
| `app/api/health-insights/route.ts` | Serverless route analyzing adherence counts and symptoms using Gemini 2.5 Flash | `next/server` | `app/caregiver/page.tsx` | Complete (Requires GEMINI_API_KEY) |
| `scripts/dev.js` | Port-checking Node.js script that kills conflicting processes on port 3000 and launches browser | `child_process` | `npm run dev` | Complete |

---

# SECTION 3: PAGE-BY-PAGE FUNCTIONALITY

### 3.1 Landing Page (`/` — `app/page.tsx`)
- **What the user sees:**
  - Centered hero section with a 3D parallax tilt effect responding to cursor movement (`onMouseMove`).
  - Animated SVG medical background featuring a glowing heart, ECG rhythm lines, and floating medical glyphs.
  - "Introducing Next-Gen Elder Care" badge, pulsating brand logo, and CTAs ("Get Started", "Learn More").
  - "The Challenge & The Answer" section comparing elderly forgetfulness with autonomous AI reminders.
  - 5 feature cards: AI Prescription Reader, Smart Voice Reminders, Caregiver Monitoring, Doctor Reports, Medication Tracking.
- **Possible Actions:**
  - Click "Get Started" -> redirects to `/patients`.
  - Click "Learn More" -> smooth scrolls down to `#about`.
  - Click header anchors -> smooth scrolls to `#hero`, `#features`, `#how-it-works`, `#about`.
- **Components Used:** Native JSX, `lucide-react` icons (`HeartPulse`, `AlertTriangle`, `Volume2`, `Users`, `FileText`, `Activity`, etc.).
- **Context States Accessed:** None directly; public static showcase.
- **API Routes Called:** None.
- **End-to-End Status:** Fully functional client-side interactive landing page.

### 3.2 Patient Daily Routine Dashboard (`/dashboard` — `app/dashboard/page.tsx`)
- **What the user sees:**
  - Top header displaying active patient, current date, and quick action links ("Add Medication", "Parse Script", "Switch Patient").
  - Left column:
    - Patient Profile Card (name, age, gender, condition, caregiver, preferred voice language).
    - Today's Care Snapshot with an adherence rate percentage circle (e.g. `85%`) and counters for Scheduled, Completed, Missed, and Next Reminder.
    - Live Reminder Assistant Monitor showing synthesizer status (`Active • Female Voice: ...`), next upcoming alert, and last triggered alert with status badge.
    - Reminder History Log with timestamped entries.
    - Urgent Missed Doses banner if any doses have status `"missed"`.
    - Judge's Demo & Test Panel allowing 1-minute, 2-minute, or 5-minute schedule offsets and Fast-Forward Demo toggle.
    - Caregiver synced connection card.
  - Right column:
    - Hourly Medication Schedule broken down into 4 routines: Morning (06:00–11:59), Afternoon (12:00–16:59), Evening (17:00–19:59), Night (20:00–23:59).
    - Individual medicine cards showing medicine name, dosage, exact time, notes, and status badge (`Taken`, `Missed`, `Pending`).
- **Possible Actions:**
  - Click "Taken" on pending dose -> marks dose as taken, records timestamp, recalculates adherence percentage ring.
  - Click "Miss" on pending dose -> marks dose as missed, shows missed dose alert banner.
  - Click "Undo" on completed dose -> reverts status back to pending.
  - Click speaker icon (`Volume2`) -> speaks the reminder aloud immediately in patient's preferred language.
  - Click pencil icon -> opens `/add-medicine?id=<medId>` to edit schedule.
  - Click trash icon -> prompts confirmation dialog and deletes medicine from state and local storage.
  - Judge's Demo Panel -> selects medicine, schedules reminder in 1/2/5 minutes, updates `reminderTimes`.
- **Components Used:** `ReminderEngine.tsx` helper functions (`formatTime12h`, `getLocalizedReminder`, `speakTextWithVoice`), `lucide-react` icons.
- **Context States Accessed:** `activeProfile`, `medicines`, `trackingLogs`, `activeReminders`, `reminderHistory`, `voiceReminderStatus`, `lastReminderTriggered`, `isFastDemoMode`, `markAsTaken`, `markAsMissed`, `resetLogStatus`, `deleteMedicine`, `updateMedicine`, `setIsFastDemoMode`.
- **API Routes Called:** None directly (all state operations are local).
- **End-to-End Status:** Fully functional. Interactive state changes update immediately across the UI.

### 3.3 Prescription Upload (`/upload` — `app/upload/page.tsx`)
- **What the user sees:**
  - Drag-and-drop file upload zone supporting PNG, JPG, or PDF.
  - "Use Sample Medical Script" button for demo testing without real images.
  - Image preview pane displaying the uploaded file or sample clinic script.
  - Extraction progress animation with 5 staged status messages.
  - Editable verification table listing extracted medicines with name, dosage, frequency, duration, exact time, dietary notes, and time-of-day slots (`morning`, `afternoon`, `evening`, `night`).
  - Preserved OCR data inspection block showing original raw strings extracted by the AI.
- **Possible Actions:**
  - Upload an image file -> triggers base64 conversion and sends payload to `POST /api/parse-prescription`.
  - Click "Use Sample Medical Script" -> loads sample graphic and executes simulated parsing pipeline.
  - Edit medicine name, dosage, duration, exact reminder time, instructions, or time-of-day tags inline.
  - Select/unselect individual medicines via checkboxes.
  - Click "Use Extracted Medications (N)" -> calls `addMedicines()` in `AppContext`, logs pending doses for today, and redirects to `/dashboard`.
- **Components Used:** `lucide-react` icons (`Upload`, `FileText`, `Sparkles`, `Check`, `RotateCcw`, `CheckCircle`, `AlertCircle`).
- **Context States Accessed:** `activeProfile`, `addMedicines`.
- **API Routes Called:** `POST /api/parse-prescription`.
- **End-to-End Status:** Working. When `GEMINI_API_KEY` is present, it parses live prescription images. When the API fails or no key is present, it catches the error and falls back to pre-seeded `mockParsedMeds`, allowing testing to proceed.

### 3.4 Add / Edit Medicine (`/add-medicine` — `app/add-medicine/page.tsx`)
- **What the user sees:**
  - Header indicating "Log Medication Details" or "Edit Patient Medication".
  - Form fields: Medication Name, Dosage, Frequency (Daily, Twice Daily, Three Times Daily, Weekly, PRN), Duration (Days).
  - Advanced Multi-Time Scheduling Subform allowing users to select routine slots (`morning`, `afternoon`, `evening`, `night`) and set exact times (`HH:MM`).
  - Active Reminder Schedule cards with edit and delete controls.
  - Clinical Notes / Special Instructions input.
  - "Save Medication" / "Update Medication Details" submit button.
- **Possible Actions:**
  - Fill out inputs and click "Add Reminder Time" -> appends schedule slot to sub-list.
  - Edit or delete individual reminder slots.
  - Submit form -> calls `addMedicine()` or `updateMedicine()` in `AppContext` and navigates back to `/dashboard`.
- **Components Used:** `ReminderEngine.tsx` helper (`formatTime12h`), `lucide-react` icons. Wrapped in React `Suspense` boundary for `useSearchParams()`.
- **Context States Accessed:** `activeProfile`, `addMedicine`, `updateMedicine`, `allMedicines`.
- **API Routes Called:** None.
- **End-to-End Status:** Fully functional end-to-end CRUD for medicine schedules.

### 3.5 Voice Reminders Configuration (`/reminders` — `app/reminders/page.tsx`)
- **What the user sees:**
  - Voice Synthesizer Calibration card with sliders for Spoken Pace (Speed 50%–150%) and Speaker Frequency (Pitch 70%–130%).
  - Preferred Reminder Language dropdown (10 languages).
  - Detected Browser Voice display (identifies local system voices matching selected language, prioritizing female voices like `Google US English`, `Microsoft Zira`, `Samantha`).
  - Live Synthesizer Preview displaying the exact spoken phrase template.
  - "Test Female Voice" button.
  - Medication Announcement Deck listing all active medications for today with one-click "Announce" buttons.
  - Manual Alert Simulator panel with "Trigger Manual Simulation" button and audio mute toggle.
  - Floating simulated reminder card with "Mark as Taken" and "Snooze" controls.
- **Possible Actions:**
  - Adjust sliders or change language -> updates state and calls `updateProfile()` in Context.
  - Click "Test Female Voice" or "Announce" -> triggers `speakTextWithVoice()` via Web Speech Synthesis.
  - Click "Trigger Manual Simulation" -> opens test alert modal and announces reminder immediately.
- **Components Used:** `ReminderEngine.tsx` helpers (`formatTime12h`, `getLanguageCode`, `getActiveVoice`, `getLocalizedReminder`, `speakTextWithVoice`, `getLocalizedFeedback`), `lucide-react` icons.
- **Context States Accessed:** `activeProfile`, `medicines`, `trackingLogs`, `markAsTaken`, `updateProfile`.
- **API Routes Called:** None.
- **End-to-End Status:** Fully functional client-side speech synthesis testing laboratory.

### 3.6 Caregiver Dashboard (`/caregiver` — `app/caregiver/page.tsx`)
- **What the user sees:**
  - Urgent Compliance Warning banner (displayed when `caregiverAlerts` has entries for this patient).
  - Compliance Analytics card with circular SVG compliance ring and progress bars for Taken, Missed, and Caregiver Link.
  - Intake Log & Activity Events vertical timeline showing chronological medicine events.
  - Symptom Log & Patient Diary with an input form (note + mild/moderate/severe select) and history list.
  - AI Health Insight card displaying calculated risk level badge, pattern analysis summary, actionable recommendation, and "Generate Insight" button.
  - Clinical Care Plan card showing condition, clinical instructions, assigned doctor, clinic, follow-up date, and caregiver remarks.
  - "Edit Clinical Care Plan" modal dialog.
- **Possible Actions:**
  - Click "Dial Patient" -> simulates outgoing caregiver telephone check-in.
  - Click "Acknowledge Missed Doses" -> calls `clearAlertsForPatient()`, clearing active banners.
  - Submit symptom form -> appends log via `addSymptomLog()`.
  - Delete symptom -> removes entry via `deleteSymptomLog()`.
  - Click "Generate Insight" -> sends recent adherence counts and symptom logs to `POST /api/health-insights`.
  - Open and save Care Plan modal -> calls `updateProfile()` in `AppContext`.
- **Components Used:** `ReminderEngine.tsx` helper (`formatTime12h`), `lucide-react` icons.
- **Context States Accessed:** `activeProfile`, `medicines`, `trackingLogs`, `symptomLogs`, `updateProfile`, `addSymptomLog`, `deleteSymptomLog`, `caregiverAlerts`, `clearAlertsForPatient`.
- **API Routes Called:** `POST /api/health-insights`.
- **End-to-End Status:** Fully functional. Note: `POST /api/health-insights` requires `GEMINI_API_KEY` to succeed; without it, an error message appears.

### 3.7 Consultation Summarizer (`/consultation` — `app/consultation/page.tsx`)
- **What the user sees:**
  - Header with patient metadata and "Load Demo Consultation" button.
  - Left column:
    - Live Audio & Voice Intake card with "Start Recording" (microphone toggle) and "Stop & Summarize" buttons.
    - Real-time editable transcript textarea showing live speech-to-text words.
    - Character counter and "Summarize Transcript" button.
    - Incompatible browser warning banner if `SpeechRecognition` is absent.
  - Right column:
    - AI Clinical Summary card displaying Diagnosis, Prescriptions Mentioned badges, Instructions & Guidelines, Action Items checklist, Follow-Up Date, Caregiver Executive Summary, Risk Level badge (Low, Medium, High), and "Save to Patient Profile" button.
- **Possible Actions:**
  - Click "Start Recording" -> initializes `SpeechRecognition` / `webkitSpeechRecognition`, captures microphone audio, updates textarea in real time.
  - Click "Load Demo Consultation" -> populates textarea with realistic multi-turn clinical dialogue between doctor and patient, then triggers summary.
  - Click "Stop & Summarize" or "Summarize Transcript" -> sends transcript to `POST /api/summarize-consultation`.
  - Click "Save to Patient Profile" -> calls `addConsultationSummary()` in Context, persisting record to `allConsultationSummaries` (visible immediately on `/report`).
- **Components Used:** Web Speech Recognition (`window.SpeechRecognition || window.webkitSpeechRecognition`), `lucide-react` icons.
- **Context States Accessed:** `activeProfile`, `addConsultationSummary`.
- **API Routes Called:** `POST /api/summarize-consultation`.
- **End-to-End Status:** STT recording and transcript editing work natively in Chrome/Edge. Gemini summarization works when `GEMINI_API_KEY` is present. Without an API key, an error is caught and displayed; there is currently no automatic mock fallback in the API route.

### 3.8 Pre-Visit Doctor Report (`/report` — `app/report/page.tsx`)
- **What the user sees:**
  - Screen action bar with "Back to Dashboard", "Switch Patient", and "Print / Download PDF Report" button (hidden during print).
  - Left column (interactive, hidden during print):
    - Interactive Consultation Notes form allowing physician or caregiver to write Clinical Observation Notes, Directions/Adjustments, and Physician Signature Name.
  - Right column (printable medical document paper):
    - Hospital header ("Metro General Health Alliance - Department of Geriatric Compliance").
    - Patient Demographics & Baseline Compliance Rate (`%`).
    - Active Prescription Schedule table (medication, dosage, frequency, times, instructions).
    - Non-Adherence Log table listing all missed doses with dates and scheduled times.
    - Symptom Journal & Caregiver Diaries list.
    - Doctor Consultation & AI Clinical Summaries section rendering saved visit records with risk badges and collapsible raw audio transcripts.
    - Physician Assessment & Directions section dynamically populated from interactive form inputs.
    - Formal physician signature line with date.
- **Possible Actions:**
  - Type in observation notes, plan adjustments, or signature -> updates paper view instantly.
  - Click "Print / Download PDF Report" -> invokes `window.print()`. CSS `@media print` rules hide navigational controls, backgrounds, and sidebars, rendering a clean clinical document.
  - Click "Delete" on saved consultation summaries -> removes record via `deleteConsultationSummary()`.
- **Components Used:** `ReminderEngine.tsx` helper (`formatTime12h`), `lucide-react` icons.
- **Context States Accessed:** `activeProfile`, `medicines`, `trackingLogs`, `symptomLogs`, `consultationSummaries`, `deleteConsultationSummary`.
- **API Routes Called:** None.
- **End-to-End Status:** Fully functional. Print stylesheet creates a clean, paper-ready clinical summary.

### 3.9 Patient Accounts Portal (`/patients` — `app/patients/page.tsx`)
- **What the user sees:**
  - Header banner: "Patient Accounts Portal - Access Gate".
  - Left column:
    - Grid of registered patient profile cards (e.g. Mr. Ramesh, Mrs. Kamla) showing age, condition, caregiver, voice language, and reminder style.
    - "Active" status indicator on the currently selected patient.
    - "Select Profile" button and "Delete Patient Record" button.
  - Right column:
    - "Register New Patient" form with fields: Full Name, Age, Gender, Medical Condition / Notes, Caregiver Name, Reminder Language (10 options), Reminder Style (`both`, `voice`, `popup`).
- **Possible Actions:**
  - Click "Select Profile" -> calls `selectProfile(id)`, updates `activeProfileId` in `localStorage`, and routes to `/dashboard`.
  - Fill out form and submit -> calls `createProfile()` in Context, generates a unique ID, switches active profile, and routes to `/dashboard`.
  - Click delete icon -> deletes patient profile and cascades deletion across associated medicines, tracking logs, symptoms, and consultations.
- **Components Used:** `lucide-react` icons (`UserCheck`, `UserPlus`, `Trash2`, `ChevronRight`).
- **Context States Accessed:** `profiles`, `activeProfileId`, `selectProfile`, `createProfile`, `deleteProfile`.
- **API Routes Called:** None.
- **End-to-End Status:** Fully functional multi-patient account management.

---

# SECTION 4: CENTRAL STATE MANAGEMENT

### 4.1 Data Models & Interfaces (`context/AppContext.tsx`)

```typescript
export interface PatientProfile {
  id: string;                           // Unique identifier, e.g. "profile-ramesh"
  name: string;                         // Full name, e.g. "Mr. Ramesh"
  age: number;                          // Patient age, e.g. 72
  gender: string;                       // "Male" | "Female" | "Other"
  condition: string;                    // Clinical condition, e.g. "Blood Pressure & Hypertension"
  caregiverName: string;                // Primary caregiver, e.g. "Anil"
  language: string;                     // Reminder language, e.g. "English", "Hindi", "Tamil"
  reminderStyle: "voice" | "popup" | "both"; // Mode of alert
  doctorName: string;                   // Attending physician, e.g. "Dr. Sarah Alcott"
  clinicName: string;                   // Clinic name, e.g. "Metro Health Cardiology Clinic"
  precautions: string;                  // Dietary/lifestyle directives
  followUpDate: string;                 // Scheduled follow-up date (YYYY-MM-DD)
  caregiverRemarks?: string;            // Free-text caregiver notes
}

export interface ReminderTime {
  id: string;                           // Unique ID, e.g. "rt-1718000000-abcde"
  timeSlot: "morning" | "afternoon" | "evening" | "night";
  time: string;                         // 24-hour time format "HH:MM", e.g. "08:00"
}

export interface Medicine {
  id: string;                           // Unique medicine ID, e.g. "med-1"
  patientId: string;                    // Foreign key linking to PatientProfile.id
  name: string;                         // Drug name, e.g. "Amlodipine (BP tablet)"
  dosage: string;                       // e.g. "5mg", "1 tablet"
  frequency: string;                    // e.g. "Daily", "Twice Daily"
  timeOfDay: string[];                  // Legacy compatibility array, e.g. ["morning"]
  exactTime: string;                    // Primary reminder time "HH:MM"
  reminderTimes: ReminderTime[];        // Granular array of all scheduled slots
  duration: number;                     // Total days prescribed, e.g. 30
  startDate: string;                    // Date started "YYYY-MM-DD"
  notes: string;                        // Instructions, e.g. "Take after breakfast"
  active: boolean;                      // Medication active status
  originalOcrData?: {                   // Verifiable audit record from Gemini Vision OCR
    name?: string;
    dosage?: string;
    exactTime?: string;
    duration?: number;
    notes?: string;
  };
}

export interface TrackingLog {
  id: string;                           // Unique log ID
  patientId: string;                    // Foreign key linking to PatientProfile.id
  date: string;                         // "YYYY-MM-DD"
  medicineId: string;                   // Foreign key linking to Medicine.id
  timeSlot: string;                     // "morning" | "afternoon" | "evening" | "night"
  status: "taken" | "missed" | "pending";
  timestamp?: string;                   // Exact time recorded, e.g. "2026-06-18 08:15"
}

export interface SymptomLog {
  id: string;                           // Unique symptom entry ID
  patientId: string;                    // Foreign key linking to PatientProfile.id
  date: string;                         // "YYYY-MM-DD"
  severity: "mild" | "moderate" | "severe";
  notes: string;                        // Patient/caregiver description
}

export interface ActiveReminder {
  id: string;                           // Unique trigger run ID
  medicineId: string;                   // Target medicine ID
  medicineName: string;                 // Cached drug name
  dosage: string;                       // Cached dosage
  timeSlot: "morning" | "afternoon" | "evening" | "night";
  scheduledTime: string;                // "HH:MM"
  date: string;                         // "YYYY-MM-DD"
  triggerCount: number;                 // Escalation counter: 1, 2, or 3
  lastTriggeredTime: number;            // Timestamp in ms
  nextTriggerTime: number;              // Timestamp in ms for next trigger/snooze
  status: "active" | "snoozed" | "taken" | "missed";
  notes?: string;
  isDemo?: boolean;
}

export interface ReminderHistoryItem {
  id: string;                           // Unique history record ID
  medicineId: string;
  medicineName: string;
  dosage: string;
  timeSlot: string;
  scheduledTime: string;                // "HH:MM"
  timestamp: string;                    // Trigger time "HH:MM"
  date: string;                         // "YYYY-MM-DD"
  status: "triggered" | "snoozed" | "taken" | "missed";
}

export interface CaregiverAlert {
  id: string;                           // Unique alert ID
  patientId: string;                    // Target patient ID
  message: string;                      // Alert description
  timestamp: string;                    // Time raised "HH:MM"
  date: string;                         // "YYYY-MM-DD"
  medicineId: string;
  exactTime: string;
}

export interface ConsultationSummaryData {
  diagnosis: string;
  medicinesMentioned: string[];
  instructions: string;
  actionItems: string[];
  riskLevel: string;                    // "Low" | "Medium" | "High"
  followUpDate: string;
  summary: string;
}

export interface ConsultationSummary {
  id: string;                           // Unique summary record ID
  patientId: string;                    // Target patient ID
  transcript: string;                   // Full consultation text
  summary: ConsultationSummaryData;     // Structured clinical extraction
  createdAt: string;                    // ISO timestamp
}
```

### 4.2 State Initialization and Self-Healing Database Migration
- When `AppProvider` mounts, state initializes with hardcoded fallback seed data:
  - Profiles: `defaultProfiles` (`Mr. Ramesh` and `Mrs. Kamla`).
  - Medicines: `defaultMedicines` (Amlodipine, Metformin, Vitamin D3 for Ramesh; Glipizide, Atorvastatin for Kamla).
  - Tracking logs: `defaultLogs` (seed adherence logs for today).
  - Symptoms: `defaultSymptomLogs` (mild headaches, dizziness, elevated glucose).
- A hydration `useEffect` reads browser `localStorage`:
  - Keys loaded: `cc_theme`, `cc_profiles`, `cc_activeProfileId`, `cc_allMedicines`, `cc_allTrackingLogs`, `cc_allSymptomLogs`, `cc_allConsultationSummaries`, `cc_activeReminders`, `cc_reminderHistory`, `cc_caregiverAlerts`, `cc_isFastDemoMode`.
- **Three-Step Self-Healing Migration:**
  1. **Structure Normalization:** Checks every medicine record; if `reminderTimes` array is missing or empty, constructs a valid `ReminderTime` object from legacy `timeOfDay[0]` and `exactTime`.
  2. **Duplicate Medicine ID Resolution:** Detects duplicate medicine IDs across imported records, assigns new random UUIDs via `generateUniqueId("med")`, and cascades the updated IDs to corresponding entries in `allTrackingLogs`.
  3. **Duplicate ReminderTime ID Resolution:** Scans all `reminderTimes` across all medicines, replacing any duplicate keys or legacy static prefix IDs (`rt-init-`, `rt-mig-`) with unique IDs.
  4. Once validated, migrated data is committed back to `localStorage` and `isHydrated` is set to `true`.

### 4.3 Patient Profile Isolation & Reactive Filtering
- The store holds global lists (`allMedicines`, `allTrackingLogs`, `allSymptomLogs`, `allConsultationSummaries`).
- It computes filtered reactive slices matching `activeProfileId`:
  ```typescript
  const activeProfile = profiles.find(p => p.id === activeProfileId) || null;
  const medicines = allMedicines.filter(m => m.patientId === activeProfileId);
  const trackingLogs = allTrackingLogs.filter(l => l.patientId === activeProfileId);
  const symptomLogs = allSymptomLogs.filter(s => s.patientId === activeProfileId);
  const consultationSummaries = allConsultationSummaries.filter(s => s.patientId === activeProfileId);
  ```
- When `selectProfile(id)` is called, `activeProfileId` changes, immediately updating all filtered views across the Dashboard, Reminders, Caregiver Hub, and Doctor Report.

### 4.4 AppContext Actions & Parameters

| Function Name | Parameters | State & Storage Impact |
|---|---|---|
| `selectProfile` | `(id: string)` | Sets `activeProfileId`, immediately re-filtering all patient data |
| `createProfile` | `(profile: Omit<PatientProfile, "id">)` | Generates unique ID (`profile-...`), appends to `profiles`, sets as active |
| `updateProfile` | `(id: string, updated: Partial<PatientProfile>)` | Updates matching patient profile fields in `profiles` |
| `deleteProfile` | `(id: string)` | Removes patient profile and cascades deletion across all medicines, logs, symptoms, and consultations |
| `addMedicine` | `(medicine: Omit<Medicine, "id" \| "active" \| "patientId" \| "reminderTimes"> & { reminderTimes?: ReminderTime[] })` | Validates unique ID, appends to `allMedicines`, creates initial `pending` tracking logs for today |
| `addMedicines` | `(medicines: ...[])` | Bulk adds medicines and creates corresponding `pending` tracking logs |
| `updateMedicine` | `(id: string, updated: Partial<Medicine>)` | Updates fields on matching medicine in `allMedicines` |
| `deleteMedicine` | `(id: string)` | Deletes medicine, removes associated tracking logs and active reminders |
| `markAsTaken` | `(medicineId: string, date: string, timeSlot: string)` | Finds or creates tracking log entry, sets `status: "taken"`, appends `timestamp: "YYYY-MM-DD HH:MM"` |
| `markAsMissed` | `(medicineId: string, date: string, timeSlot: string)` | Finds or creates tracking log entry, sets `status: "missed"` |
| `resetLogStatus` | `(medicineId: string, date: string, timeSlot: string)` | Reverts log to `status: "pending"`, removes matching active reminders |
| `addSymptomLog` | `(log: Omit<SymptomLog, "id" \| "patientId">)` | Prepends new symptom log to `allSymptomLogs` with generated ID |
| `deleteSymptomLog` | `(id: string)` | Removes matching symptom from `allSymptomLogs` |
| `addConsultationSummary` | `(summary: Omit<ConsultationSummary, "id" \| "patientId" \| "createdAt">)` | Prepends new consultation summary with timestamp to `allConsultationSummaries` |
| `deleteConsultationSummary` | `(id: string)` | Removes matching consultation summary |
| `clearAlertsForPatient` | `(patientId: string)` | Removes all caregiver alerts where `alert.patientId === patientId` |
| `toggleTheme` | `()` | Toggles theme between `"light"` and `"dark"`, updates `localStorage.cc_theme`, adds/removes `.dark` on `document.documentElement` |

### 4.5 Cross-Page Reactivity Trace Example
1. On `/upload`, the user commits parsed medicines via `addMedicines()`.
2. `addMedicines()` updates `allMedicines` and `allTrackingLogs` in `AppContext`.
3. An effect syncs these to `localStorage.cc_allMedicines` and `localStorage.cc_allTrackingLogs`.
4. The router navigates to `/dashboard`.
5. The dashboard reads `medicines` and `trackingLogs` from `useAppState()`.
6. The schedule timeline immediately renders the new medicines in their correct time slots (Morning, Afternoon, Evening, Night) with `pending` badges.
7. Simultaneously, `ReminderEngine` running in `RootLayout` detects the updated `medicines` array in its dependencies and starts polling against their scheduled reminder times.

---

# SECTION 5: VOICE SYSTEM AUDIT

### 5.1 Architecture of Existing Voice Implementation
Voice capabilities in CareCompanion AI are implemented using native HTML5 Web Speech APIs:
- **Speech Synthesis (TTS):** Handled via `window.speechSynthesis` and `SpeechSynthesisUtterance`.
- **Speech Recognition (STT):** Handled via `window.SpeechRecognition || window.webkitSpeechRecognition`.

### 5.2 Speech Synthesis (Output) Implementation
- **Location:** Defined in `components/ReminderEngine.tsx` and consumed in `components/ReminderModal.tsx`, `app/dashboard/page.tsx`, and `app/reminders/page.tsx`.
- **Primary Functions:**
  - `getLanguageCode(language?: string): string`: Maps language names to BCP-47 tags:
    - English -> `en-US`
    - Hindi -> `hi-IN`
    - Tamil -> `ta-IN`
    - Telugu -> `te-IN`
    - Kannada -> `kn-IN`
    - Malayalam -> `ml-IN`
    - Marathi -> `mr-IN`
    - Bengali -> `bn-IN`
    - Spanish -> `es-ES`
    - French -> `fr-FR`
  - `getLocalizedReminder(language, patientName, medName, dosage, timeSlot)`: Returns localized greeting and template for 10 languages.
    - *Tamil example (`ta-IN`):*
      Greeting: `காலை வணக்கம்` (Morning), `மதிய வணக்கம்` (Afternoon), `மாலை வணக்கம்` (Evening), `இனிய இரவு வணக்கம்` (Night).  
      Template: `${greeting} ${patientName}, இது உங்கள் கேர் கம்பானியன். மருந்து எடுத்துக்கொள்ளும் நேரம் வந்துவிட்டது. தயவுசெய்து ${medName} இன் ${dosage} அளவை எடுத்துக் கொள்ளவும்.`
    - *Hindi example (`hi-IN`):*
      Template: `${greeting} ${patientName}, यह आपका केयर कम्पैनियन है। आपकी दवा लेने का समय हो गया है। कृपया ${medName} की ${dosage} लें।`
  - `getLocalizedFeedback(language, patientName, type, isDemo)`: Returns confirmation phrase when dose is marked taken or snoozed.
    - *Tamil Taken:* `மருந்து எடுத்துக்கொள்ளப்பட்டது. நன்றி, ${patientName}.`
    - *Tamil Snoozed:* `தள்ளி வைக்கப்பட்டது. நான் உங்களுக்கு ${isDemo ? "ஒரு நிமிடத்தில்" : "ஐந்து நிமிடங்களில்"} மீண்டும் நினைவூட்டுவேன்.`
  - `getActiveVoice(language)`: Searches `window.speechSynthesis.getVoices()`. First attempts exact match for target language code (e.g. `ta-IN`). If unavailable, matches language prefix (e.g. `ta`). If still unavailable, falls back to English natural female voices by keyword (`google us english`, `microsoft zira`, `samantha`, `victoria`, `female`).
  - `speakTextWithVoice(speechText, langCode, languageName, rate, pitch, onStartSpeech, onEndSpeech, onErrorSpeech)`: Cancels previous speech (`speechSynthesis.cancel()`), creates `SpeechSynthesisUtterance`, sets rate (`0.82` for elder clarity) and pitch (`1.05`), assigns selected voice, binds lifecycle callbacks (`onstart`, `onend`, `onerror`), and calls `speechSynthesis.speak()`.

### 5.3 Speech Recognition (Input) Implementation
- **Location:** Exists exclusively in `app/consultation/page.tsx`.
- **Initialization:**
  ```typescript
  const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
  const rec = new SpeechRecognition();
  rec.continuous = true;
  rec.interimResults = true;
  rec.lang = "en-US";
  ```
- **Lifecycle Management:**
  - `rec.onresult`: Iterates over result index, appends final transcripts to state, updates temporary interim text.
  - `rec.onerror`: Catches error codes; if `not-allowed`, surfaces a permission error warning.
  - `rec.onend`: Sets `isRecording = false`.

### 5.4 Hands-Free vs. Touch Interactions Audit

| Feature Area | Voice Feature Present? | Hands-Free Spoken Trigger? | Requires Touch Button Click? | Classification |
|---|---|---|---|---|
| Scheduled Medicine Reminder | Yes (`speakReminder` TTS) | Output is hands-free (speaks on clock match) | Displaying modal is hands-free, but **confirmation requires clicking "I Have Taken It"** | **PARTIALLY IMPLEMENTED** |
| Reminder Snooze | Yes (`handleSnooze` TTS) | No | **Requires clicking "Remind Me in 1 Min / 5 Mins"** | **NOT IMPLEMENTED** (Touch only) |
| Dashboard Assistant ("What's next?") | No | No voice query assistant exists | No assistant interface exists | **NOT IMPLEMENTED** |
| Dashboard Symptom Logging | No | No voice logging on dashboard | Entered via text inputs in `/caregiver` | **NOT IMPLEMENTED** |
| Doctor Consultation Recording | Yes (`SpeechRecognition` STT) | Dictation is spoken | Must click "Start Recording" & "Stop & Summarize" | **PARTIALLY IMPLEMENTED** |
| Manual Voice Tester (`/reminders`) | Yes (`speakTextWithVoice` TTS) | No | Click "Test Female Voice" or "Announce" | **IMPLEMENTED** (For calibration) |

### 5.5 Limitations and Environmental Risks
1. **No Hands-Free Recognition Loop in Modal:** When a reminder triggers, `ReminderModal` displays and TTS announces the dose. However, `SpeechRecognition` is never started. An elderly bedridden patient cannot say "Taken", "Haan le li", or "Eduthuten" to dismiss the alarm; they must physically touch the screen.
2. **Indian Regional Accent & Code-Switching (Tanglish / Hinglish):**
   - In `app/consultation/page.tsx`, `rec.lang = "en-US"` is hardcoded. If an Indian doctor or patient mixes Tamil and English ("BP tablet eduthuten but headache irukku"), the standard `en-US` acoustic model misrecognizes words or drops phrases entirely.
3. **TTS-to-STT Self-Triggering (Audio Feedback Loop):**
   - If speech recognition is activated while speech synthesis is speaking through the same device speaker, the microphone records the assistant's own voice prompt as patient speech. STT must only start *after* `utterance.onend` fires.
4. **Browser Autoplay & Audio Permission Policies:**
   - Chrome and Safari block unprompted audio playback until the user has performed at least one user gesture (click/tap) on the page. If the page reloads and sits untouched, background TTS triggers may be blocked by the browser.
5. **Browser Incompatibility:**
   - Web Speech Recognition (`webkitSpeechRecognition`) is supported in Chrome, Edge, and Safari, but is unsupported in Firefox and desktop Brave (unless shields/speech flags are manually adjusted).

---

# SECTION 6: REMINDER ENGINE AUDIT

### 6.1 Reminder Architecture & Lifecycle

```mermaid
sequenceDiagram
    autonumber
    participant Clock as System Clock (1s interval)
    participant Engine as ReminderEngine.tsx
    participant State as AppContext (activeReminders)
    participant TTS as Web Speech Synthesis
    participant Modal as ReminderModal.tsx
    participant User as Elderly Patient
    participant Caregiver as Caregiver Dashboard

    Clock->>Engine: Tick every 1000ms
    Engine->>Engine: Match rt.time == currentHHMM
    alt Match Found & Not Already Completed
        Engine->>State: Insert ActiveReminder (triggerCount: 1, next: +5m/1m)
        Engine->>TTS: speakReminder(medName, dosage, slot, patientName)
        TTS-->>User: Audible spoken voice alert
        State-->>Modal: dueReminders.length > 0 -> Overlay Appears
    end

    alt Patient Clicks "I Have Taken It"
        User->>Modal: Click "I Have Taken It"
        Modal->>State: markAsTaken(medId, date, slot)
        Modal->>TTS: speakTextWithVoice("Dose marked taken. Thank you...")
        Modal->>State: Remove ActiveReminder (Modal Closes)
    else Patient Clicks "Snooze"
        User->>Modal: Click "Remind Me in 5 Mins"
        Modal->>State: Update status: "snoozed", nextTriggerTime: now + 5m
        Modal->>TTS: speakTextWithVoice("Snoozed. I will remind you...")
        State-->>Modal: Modal Closes (waits for next interval)
    else Unattended Escalation (No Response)
        Clock->>Engine: Tick (now >= nextTriggerTime)
        alt triggerCount < 3 (Recurrence 2 or 3)
            Engine->>State: triggerCount++, status: "active", next: now + 5m
            Engine->>TTS: speakReminder(...) (Spoken alert repeats)
            State-->>Modal: Modal Re-awakens
        else triggerCount >= 3 (Final Threshold Reached)
            Engine->>State: markAsMissed(medId, date, slot)
            Engine->>State: Dispatch CaregiverAlert("Patient missed his/her medicine")
            Engine->>State: Set status: "missed" -> Filtered out (Modal Closes)
            State-->>Caregiver: Pulsing Red Urgent Alert Banner Appears
        end
    end
```

### 6.2 Polling Mechanism & Interval Logic
- `components/ReminderEngine.tsx` instantiates two separate background timers using `setInterval(..., 1000)`:
  1. **Schedule Poller (Lines 348–433):**
     - Executes every 1000ms.
     - Formats `currentHHMM = `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}``.
     - Iterates through `medicines`. For each active medicine, iterates `reminderTimes`.
     - When `rt.time === currentHHMM`:
       - Checks `processedKeys.current.has(matchKey)` where `matchKey = `${med.id}-${rt.timeSlot}-${todayStr}-${currentHHMM}``.
       - Checks `trackingLogs` to ensure dose is not already `"taken"` or `"missed"`.
       - Checks `activeReminders` to ensure dose is not already active.
       - If clean: adds `matchKey` to `processedKeys.current`, creates `ActiveReminder`, appends `ReminderHistoryItem`, updates `voiceReminderStatus`, and calls `speakReminder()`.
  2. **Escalation & Snooze Countdown Manager (Lines 436–535):**
     - Executes every 1000ms.
     - Iterates `activeReminders` where status is `"active"` or `"snoozed"`.
     - Checks if `Date.now() >= reminder.nextTriggerTime`.
     - Interval duration is dynamically set:
       - Normal mode: `5 * 60 * 1000` (5 minutes).
       - Fast Demo Mode (`isFastDemoMode: true`): `1 * 60 * 1000` (60 seconds).

### 6.3 Escalation Rules Exactly as Implemented
- **Trigger 1 (Minute 0):** Initial trigger when system clock matches `scheduledTime`.
  - `triggerCount = 1`.
  - Spoken TTS alert plays.
  - `ReminderModal` renders fullscreen overlay.
  - Next trigger scheduled for `now + interval` (1m in demo / 5m normal).
- **Trigger 2 (Minute 1 in demo / Minute 5 normal):** If neither Taken nor Snooze was selected, or if Snoozed:
  - `triggerCount = 2`.
  - Spoken TTS alert repeats.
  - `ReminderModal` reactivates if snoozed.
  - Next trigger scheduled for `now + interval`.
- **Trigger 3 (Minute 2 in demo / Minute 10 normal):** Final reminder attempt:
  - `triggerCount = 3`.
  - Spoken TTS alert repeats.
  - Next trigger scheduled for `now + interval`.
- **Escalation Threshold (Minute 3 in demo / Minute 15 normal):** If unacknowledged after 3 triggers:
  - `markAsMissed(reminder.medicineId, reminder.date, reminder.timeSlot)` is executed.
  - Tracking log updated to `"missed"`.
  - Caregiver alert created:
    ```typescript
    const caregiverMsg = `${activeProfile.name} missed ${
      activeProfile.gender === "Female" ? "her" : activeProfile.gender === "Male" ? "his" : "their"
    } ${formatTime12h(reminder.scheduledTime)} medicine.`;
    const newAlert: CaregiverAlert = {
      id: `alert-${Date.now()}`,
      patientId: activeProfile.id,
      message: caregiverMsg,
      timestamp: currentHHMM,
      date: reminder.date,
      medicineId: reminder.medicineId,
      exactTime: reminder.scheduledTime
    };
    setCaregiverAlerts(alerts => [newAlert, ...alerts]);
    ```
  - Reminder marked as `"missed"` and filtered out of `activeReminders`, automatically dismissing `ReminderModal`.

### 6.4 Technical Vulnerabilities in Reminder Engine
1. **Hourly `processedKeys` Clear Race Condition:**
   - In `ReminderEngine.tsx` line 427:
     ```typescript
     if (now.getSeconds() === 0 && now.getMinutes() === 0) {
       processedKeys.current.clear();
     }
     ```
     If a medicine is scheduled exactly at `00:00` (midnight), `processedKeys.clear()` runs at the exact same second (`00:00:00`), risking duplicate triggers within that minute.
2. **Page Reload Duplicate Risk:**
   - `processedKeys` is an in-memory `useRef`. If the user refreshes the page during the minute a reminder was triggered, `processedKeys` is empty. However, the check `isAlreadyActive` (against `activeReminders` in `localStorage`) mitigates this unless the reminder was dismissed without being marked taken or missed.
3. **`useEffect` Re-subscription Overhead:**
   - `ReminderEngine.tsx` includes `trackingLogs`, `medicines`, and `activeReminders` in its `useEffect` dependency array. Every time a dose is taken, the 1-second polling timer is destroyed and re-instantiated. While functional, wrapping state mutations in functional updates or splitting timer logic would prevent timer resets.

---

# SECTION 7: BACKEND API AUDIT

### 7.1 Overview of Serverless Endpoints
All backend API routes reside under `app/api/` and run server-side within Next.js App Router route handlers (`export async function POST(req: NextRequest)`).

```mermaid
flowchart LR
    A["Client App (/upload, /caregiver, /consultation)"] -->|POST JSON| B["Next.js Route Handlers (app/api/*)"]
    B -->|Check process.env.GEMINI_API_KEY| C{"Key Present?"}
    C -->|Yes| D["Google Gemini 2.5 Flash REST API"]
    D -->|response_mime_type: application/json| E["Sanitize & Validate JSON"]
    E -->|JSON Response| A
    C -->|No| F["Currently Returns HTTP 500 Error"]
```

---

### 7.2 `POST /api/parse-prescription` (`app/api/parse-prescription/route.ts`)
- **Purpose:** Extracts structured medication names, strengths, timings, frequencies, and durations from an uploaded prescription image.
- **Request JSON Schema:**
  ```json
  {
    "imageBase64": "string (base64 encoded image string, required)",
    "mediaType": "string (optional, e.g. 'image/jpeg', 'image/png')"
  }
  ```
- **Validation Logic:** Checks `if (!imageBase64)` -> returns HTTP 400 `{ "error": "No image provided" }`.
- **Gemini Model:** `gemini-2.5-flash` via endpoint `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent`.
- **Prompt Construction:**
  ```
  You are reading a doctor's prescription image. Extract every medicine mentioned and return ONLY a valid JSON array (no markdown, no explanation), format:
  [{"name": "Medicine name", "dosage": "e.g. 5mg", "frequency": "e.g. Daily", "timeOfDay": ["morning"], "exactTime": "HH:MM", "duration": 30, "notes": "special instructions"}]
  timeOfDay must only use: morning, afternoon, evening, night. If unclear, return [].
  ```
- **Enforced Generation Config:** `{ "response_mime_type": "application/json" }`.
- **Response Transformation:** Strips markdown fences (`/```json|```/g`), parses JSON array, iterates items assigning unique ID `ext-med-${Date.now()}-${i}`, defaults `exactTime` to `"00:00"` if missing, sets `reminderStatus` to `"Scheduled"` or `"Needs Time"`, and embeds `originalOcrData`.
- **Response JSON Schema:**
  ```json
  {
    "meds": [
      {
        "id": "ext-med-1718000000000-0",
        "name": "Amlodipine",
        "dosage": "5mg",
        "frequency": "Daily",
        "timeOfDay": ["morning"],
        "exactTime": "08:00",
        "duration": 30,
        "notes": "Take after breakfast",
        "reminderStatus": "Scheduled",
        "originalOcrData": {
          "name": "Amlodipine",
          "dosage": "5mg",
          "exactTime": "08:00",
          "duration": 30,
          "notes": "Take after breakfast"
        }
      }
    ]
  }
  ```
- **Environment Variables Required:** `process.env.GEMINI_API_KEY`.
- **Missing Key Behavior:** `fetch` fails with HTTP 400/403 from Google AI Studio; catch block logs error and returns HTTP 500 `{ "error": "Failed to process prescription" }`. Note: The client page (`/upload`) catches 500 and loads `mockParsedMeds`.

---

### 7.3 `POST /api/summarize-consultation` (`app/api/summarize-consultation/route.ts`)
- **Purpose:** Extracts diagnoses, mentioned medicines, patient directions, action items, risk level, and follow-up date from raw consultation transcripts.
- **Request JSON Schema:**
  ```json
  {
    "transcript": "string (min 10 characters, required)",
    "patientId": "string (optional)"
  }
  ```
- **Validation Logic:** Checks `if (!transcript || transcript.trim().length < 10)` -> returns HTTP 400 `{ "error": "Transcript is too short or empty" }`.
- **Gemini Model:** `gemini-2.5-flash`.
- **Prompt Construction:**
  ```
  You are reading a doctor's consultation audio transcript. Extract key medical details and return ONLY a valid JSON object (no markdown, no explanation), using the following schema format:
  {
    "diagnosis": "Summarized medical diagnosis or condition discussed",
    "medicinesMentioned": ["Medicine name 1", "Medicine name 2"],
    "instructions": "Specific guidance given to the patient (e.g. dietary precautions, when to take meds)",
    "actionItems": ["Action item 1", "Action item 2"],
    "riskLevel": "Low / Medium / High",
    "followUpDate": "e.g. 2026-07-15, in 2 weeks, or N/A",
    "summary": "A clean, concise paragraph summarizing the appointment highlights for the caregiver"
  }
  Ensure all keys exist and are populated with correct defaults if not mentioned in the transcript.
  ```
- **Response JSON Schema:**
  ```json
  {
    "diagnosis": "Hypertension (BP 142/90)",
    "medicinesMentioned": ["Amlodipine 10mg", "Metformin 500mg", "Vitamin D3"],
    "instructions": "Increase Amlodipine to 10mg daily after breakfast. Check BP twice daily. Maintain low sodium diet and walk 30 mins daily.",
    "actionItems": ["Increase Amlodipine to 10mg", "Record BP twice daily", "Low sodium diet", "Walk 30 mins daily"],
    "riskLevel": "Medium",
    "followUpDate": "2026-07-10",
    "summary": "Doctor increased Amlodipine dosage to 10mg due to elevated BP. Patient advised to log BP twice daily and return for follow-up on July 10, 2026.",
    "originalTranscript": "...",
    "patientId": "profile-ramesh"
  }
  ```
- **Missing Key Behavior:** Throws error and returns HTTP 500 `{ "error": "Failed to summarize doctor consultation" }`. **No server-side fallback currently exists.**

---

### 7.4 `POST /api/health-insights` (`app/api/health-insights/route.ts`)
- **Purpose:** Analyzes longitudinal adherence records and recent symptom logs to generate clinical pattern insights and recommendations.
- **Request JSON Schema:**
  ```json
  {
    "patientName": "string (required)",
    "symptomLogs": [
      {
        "id": "sym-1",
        "date": "2026-06-16",
        "severity": "mild",
        "notes": "Slight headache in the afternoon"
      }
    ],
    "missedDoseCount": 2,
    "takenDoseCount": 14
  }
  ```
- **Validation Logic:**
  ```typescript
  if ((!symptomLogs || symptomLogs.length === 0) && missedDoseCount === 0) {
    return NextResponse.json({
      insight: {
        riskLevel: "none",
        summary: "Not enough data yet to generate a meaningful health insight...",
        recommendation: ""
      }
    });
  }
  ```
- **Gemini Model:** `gemini-2.5-flash`.
- **Response JSON Schema:**
  ```json
  {
    "insight": {
      "riskLevel": "moderate",
      "summary": "Patient has missed 2 doses of blood pressure medication over the last cycle, correlating with mild dizziness reports.",
      "recommendation": "Review morning routine timing with caregiver and schedule a clinic blood pressure check."
    }
  }
  ```
- **Missing Key Behavior:** Throws error and returns HTTP 500 `{ "error": "Failed to generate insight" }`. **No server-side fallback currently exists.**

---

# SECTION 8: COMPLETE USER FLOWS

### Flow A: Prescription Photo → OCR → Verification → Saving → Dashboard
1. **Starting Point:** User visits `/upload`.
2. **Action:** User drops an image file or clicks "Use Sample Medical Script".
3. **Execution:**
   - Client executes `fileToBase64(file)` and issues `fetch("/api/parse-prescription")`.
   - Server passes base64 data to Gemini 2.5 Flash Vision.
   - If server fails (missing key), client catches error and loads `mockParsedMeds`.
4. **Verification:** Extracted items display in an editable verification table. The user can adjust drug names, dosages, durations, exact times, or time-of-day slots.
5. **State Commitment:** User clicks "Use Extracted Medications (N)".
   - `handleImport()` maps selected medications into `addMedicines()` in `AppContext`.
   - `addMedicines()` assigns unique IDs, inserts items into `allMedicines`, creates initial `pending` tracking logs for today in `allTrackingLogs`, and updates `localStorage`.
6. **Result:** Router pushes to `/dashboard`, where the newly scheduled medicines appear immediately in their respective routine slot cards.

### Flow B: Schedule → Reminder Engine → Voice TTS → Modal → Taken/Snooze → Adherence
1. **Starting Point:** Active medicines exist in `AppContext`.
2. **Daemon Polling:** `ReminderEngine.tsx` ticks every 1000ms in the background.
3. **Trigger:** System clock matches a scheduled `rt.time` (e.g. `08:00`).
   - Condition verified: dose is neither taken nor missed today.
   - `ReminderEngine` inserts an `ActiveReminder` into `activeReminders` with `status: "active"` and `triggerCount: 1`.
   - `speakReminder()` invokes `speakTextWithVoice()`, playing localized natural speech through device speakers.
4. **Overlay:** `ReminderModal.tsx` detects `dueReminders.length > 0` and renders a backdrop-blurred modal over the current screen.
5. **User Action:**
   - **Option 1 (Taken):** User clicks "I Have Taken It".
     - Calls `markAsTaken(medicineId, date, timeSlot)`.
     - Tracking log updated to `status: "taken"` with exact timestamp.
     - Confirmation TTS speaks: `"Dose marked taken. Thank you, Mr. Ramesh."`
     - Reminder removed from `activeReminders` -> modal closes.
     - Dashboard adherence percentage ring immediately increases.
   - **Option 2 (Snooze):** User clicks "Remind Me in 5 Mins" (or 1 Min in Fast Demo Mode).
     - Sets reminder `status: "snoozed"` and `nextTriggerTime = now + interval`.
     - Confirmation TTS speaks: `"Snoozed. I will remind you again in five minutes."`
     - Modal closes temporarily until the timer fires again.

### Flow C: Missed Doses → Three-Tier Escalation → Caregiver Alert
1. **Starting Point:** A reminder triggered at `08:00` remains unacknowledged (neither Taken nor Snooze was clicked).
2. **Escalation Progression:**
   - At Minute 5 (Minute 1 in demo): Recurrence 2 triggers. `triggerCount = 2`. TTS speaks aloud again; modal re-awakens.
   - At Minute 10 (Minute 2 in demo): Recurrence 3 triggers. `triggerCount = 3`. TTS speaks aloud again.
   - At Minute 15 (Minute 3 in demo): Escalation threshold reached (`triggerCount >= 3`).
3. **Execution:**
   - `markAsMissed(medicineId, date, timeSlot)` updates today's tracking log to `"missed"`.
   - A `CaregiverAlert` is generated and pushed to `caregiverAlerts`.
   - Reminder is flagged `"missed"` and filtered out -> modal closes.
4. **Caregiver View:**
   - When family member visits `/caregiver`, a pulsing red banner displays: `"URGENT COMPLIANCE WARNING: Mr. Ramesh missed his 08:00 AM medicine."`
   - Adherence ring recalculates downward.
   - Caregiver can click "Dial Patient" or "Acknowledge Missed Doses".

### Flow D: Symptom Entry → AppContext → Caregiver View → Pre-Visit Report
1. **Starting Point:** Patient reports discomfort to caregiver, or caregiver observes fatigue.
2. **Entry:** Caregiver visits `/caregiver`, enters `"Felt dizzy after morning medication. BP read 132/84"`, selects `"mild"`, and clicks `"Log Entry"`.
3. **Storage:** `addSymptomLog()` prepends the entry to `allSymptomLogs` with a unique ID and persists it to `localStorage`.
4. **Insight Analysis:** Caregiver clicks "Generate Insight". Data is sent to `/api/health-insights`, returning risk evaluation and advice.
5. **Report Generation:** User navigates to `/report`.
   - Symptom appears in the "Symptom Journal & Caregiver Diaries" section.
   - Physician enters clinical notes and clicks "Print / Download PDF Report" to generate the doctor's visit packet.

### Flow E: Consultation Recording → Transcript → Gemini Summary → Saved Report
1. **Starting Point:** Patient attends a clinical checkup; caregiver or patient opens `/consultation`.
2. **Audio Capture:** User clicks "Start Recording". Browser `SpeechRecognition` transcribes speech in real time into the transcript box (or user clicks "Load Demo Consultation").
3. **Processing:** User clicks "Stop & Summarize".
   - Client sends transcript to `POST /api/summarize-consultation`.
   - Gemini parses conversation into structured diagnoses, medicines, instructions, action items, risk level, and follow-up date.
4. **Persistence:** User reviews the clinical summary and clicks "Save to Patient Profile".
   - `addConsultationSummary()` saves record to `allConsultationSummaries` in Context.
5. **Downstream Integration:** User opens `/report`. The consultation summary appears under "Doctor Consultation & AI Clinical Summaries" with risk badge and viewable transcript.

### Flow F: Patient Switching → Isolated Scopes → Real-Time View Updates
1. **Starting Point:** Caregiver is monitoring Mr. Ramesh, but needs to manage Mrs. Kamla.
2. **Action:** User clicks "Active: Mr. Ramesh" badge in Navbar or visits `/patients`.
3. **Switch:** User clicks "Select Profile" on Mrs. Kamla's card.
   - `selectProfile("profile-kamla")` sets `activeProfileId = "profile-kamla"`.
   - `localStorage.setItem("cc_activeProfileId", JSON.stringify("profile-kamla"))` executes.
4. **Re-rendering:**
   - Navbar updates badge to "Active: Mrs. Kamla".
   - `/dashboard` immediately displays Mrs. Kamla's medications (Glipizide, Atorvastatin) and adherence ring.
   - `/caregiver` switches to Kamla's condition (Type-2 Diabetes) and symptoms.
   - `ReminderEngine` re-binds polling to Kamla's schedule and preferred language ("Hindi & English").

---

# SECTION 9: HACKATHON REQUIREMENTS AUDIT

**Hackathon Track:** India Runs on Voice (Scaler × Wispr Flow) — Round 2  
**Core Requirement:** A voice-first prototype where the primary task is completed by speaking, with zero-key startup reliability.

### 9.1 Mandatory Reliability Audit

| Requirement | Audit Finding | Classification | Evidence & Code Reference |
|---|---|---|---|
| **Public GitHub Repository** | Local working copy is **not yet a git repository** (`fatal: not a git repository`). Remote URL listed in README is `https://github.com/manohhar2006-bit/carecompanion-AI.git`. | **PARTIALLY IMPLEMENTED** | `git status` failed; `.git` directory absent in project root. |
| **Starts without any API Key** | App starts and serves UI without keys. However, `/api/summarize-consultation` and `/api/health-insights` return HTTP 500 when `GEMINI_API_KEY` is missing. Only `/upload` has client fallback. | **PARTIALLY IMPLEMENTED** | Routes use `process.env.GEMINI_API_KEY!` without server-side mock fallbacks. |
| **No secret keys in repository** | `.gitignore` properly includes `.env*.local`, `.env.local`, `.env`. Repository does not track keys. | **IMPLEMENTED** | `.gitignore` lines 34–37 verified. |
| **Simple local setup** | Requires only `npm install` and `npm run dev`. Custom `scripts/dev.js` manages port conflicts automatically. | **IMPLEMENTED** | `package.json` scripts and `scripts/dev.js` verified. |
| **Working Prototype** | UI, Context, LocalStorage, Web Speech TTS, and Consultation STT function end-to-end. | **IMPLEMENTED** | `npm run lint` (0 errors) and `tsc --noEmit` passed. |

### 9.2 Voice-First Features Audit

| Feature | Classification | Evidence from Codebase |
|---|---|---|
| **1. Hands-Free Medicine Confirmation** | **NOT IMPLEMENTED** | `ReminderModal.tsx` contains only touch buttons (`<button onClick={() => handleTaken(reminder)}>`). There is no `SpeechRecognition` listener to detect spoken phrases ("Taken", "Yes", "Haan", "Eduthuten"). |
| **2. Hands-Free Snoozing** | **NOT IMPLEMENTED** | `ReminderModal.tsx` requires touching `<button onClick={() => handleSnooze(reminder)}>`. No voice snooze command listener is implemented. |
| **3. Central Tap & Speak Dashboard Assistant** | **NOT IMPLEMENTED** | `app/dashboard/page.tsx` has no microphone button, no STT assistant hook, and no command processor. The only audio button is a TTS speaker icon (`Volume2`) on each card. |
| **4. Spoken Medicine Schedule Queries** | **NOT IMPLEMENTED** | No natural language understanding or spoken intent parser exists on the dashboard to answer queries like "What is my next medicine?" or "Did I take my morning tablet?". |
| **5. Spoken Symptom Logging** | **NOT IMPLEMENTED** | Symptoms are logged exclusively through HTML text inputs and severity dropdowns on `/caregiver`. No voice-driven symptom logger exists. |
| **6. Tamil and English Voice Support** | **PARTIALLY IMPLEMENTED** | **TTS (Speech Output):** Fully implemented in `ReminderEngine.tsx` with Tamil greetings (`காலை வணக்கம்`), templates, and feedback phrases.  <br>**STT (Speech Input):** Only English (`en-US`) is configured in `consultation/page.tsx`. No Tamil or Tanglish STT exists. |
| **7. Low-Confidence Speech Fallback to Oversized Touch Buttons** | **PARTIALLY IMPLEMENTED** | Oversized touch buttons exist (`I Have Taken It`, `Remind Me in 5 Mins`, quick taken/miss buttons), but speech confidence scoring is absent because speech recognition is not yet hooked to reminders. |

---

# SECTION 10: REMAINING DEVELOPMENT TASKS

### Task 1: Zero-Key Fallback Mode
- **Goal:** Ensure all three Gemini API routes return realistic, schema-valid mock JSON when `GEMINI_API_KEY` is undefined or invalid, with a subtle "Demo Mode" badge in the Navbar.
- **Existing Relevant Files:**
  - `app/api/parse-prescription/route.ts`
  - `app/api/summarize-consultation/route.ts`
  - `app/api/health-insights/route.ts`
  - `components/Navbar.tsx`
- **Required Changes:**
  - Check `if (!process.env.GEMINI_API_KEY || process.env.GEMINI_API_KEY.includes("your_"))` at the beginning of each route handler.
  - Return realistic fallback JSON matching the exact contract.
  - In `components/Navbar.tsx`, display a subtle badge (e.g. `Demo Mode • Offline AI Fallback`) when client detects fallback mode.
- **Dependencies:** None.
- **Potential Risks:** Fallback responses must match the exact TypeScript schema expected by `AppContext` and page components.
- **Testing Strategy:** Remove or comment out `GEMINI_API_KEY` in `.env.local`, restart server, and execute prescription scan, consultation summary, and health insights.

### Task 2: Hands-Free Reminder Confirmation
- **Goal:** Enable elderly patients to say "Taken", "I took it", "Haan le li", "Eduthuten", or "Snooze" / "Later" to manage reminders hands-free.
- **Existing Relevant Files:**
  - `components/ReminderModal.tsx`
  - `components/ReminderEngine.tsx`
- **Required Changes:**
  - In `ReminderEngine.tsx`, pass an `onEndSpeech` callback to start `SpeechRecognition` *after* the TTS announcement finishes speaking.
  - In `ReminderModal.tsx`, initialize `webkitSpeechRecognition` with multi-lingual matching (`en-IN`, `ta-IN`, `hi-IN`).
  - Add intent classifier matching phrases:
    - *Taken:* `taken`, `i took it`, `have taken`, `yes`, `done`, `le li`, `eduthuten`, `aachu`.
    - *Snooze:* `snooze`, `later`, `wait`, `remind me later`, `baad mein`, `aprom`.
  - Add confidence gate (e.g. `confidence > 0.65`). If confidence is low or unclear, do *not* record dose as taken; prompt user or fall back to oversized buttons.
  - Display a pulsing microphone indicator ("Listening for 'Taken' or 'Snooze'...") with oversized fallback touch buttons remaining clickable at all times.
- **Dependencies:** Web Speech Recognition API (`webkitSpeechRecognition`).
- **Potential Risks:** Audio feedback loop if microphone opens before TTS finishes; ambient noise false positives.
- **Testing Strategy:** Test in Chrome with microphone enabled. Trigger demo reminder, allow TTS to speak, and speak "Taken" or "Eduthuten". Confirm dose marks taken and modal closes.

### Task 3: Tap & Speak Dashboard Assistant
- **Goal:** Add a prominent floating or embedded microphone button on `/dashboard` that answers schedule queries and logs symptoms via voice.
- **Existing Relevant Files:**
  - `app/dashboard/page.tsx`
  - `context/AppContext.tsx`
  - `components/ReminderEngine.tsx`
- **Required Changes:**
  - Add a prominent Tap & Speak microphone button on `/dashboard`.
  - Listen for voice commands:
    - *Query:* "What is my next medicine?" -> speaks aloud the next pending medicine and flashes/highlights that medicine card on the dashboard.
    - *Query:* "What medicines do I take today?" -> speaks summary of remaining doses.
    - *Symptom:* "I have a severe headache" or "Felt dizzy" -> extracts symptom and severity, calls `addSymptomLog()`, speaks audible confirmation, and shows immediate entry in Caregiver Hub and Doctor Report.
- **Dependencies:** `SpeechRecognition`, `speakTextWithVoice()`, `addSymptomLog()`.
- **Potential Risks:** Natural language variation. Use keyword matching and regex or lightweight intent mapping.
- **Testing Strategy:** Click microphone, speak "What is my next medicine?", verify TTS responds with correct drug name and card highlights. Speak "I have a mild fever", verify entry appears on `/caregiver`.

### Task 4: Testing and GitHub Readiness
- **Goal:** Verify zero-credential clean start, update documentation, and initialize a clean public Git repository.
- **Existing Relevant Files:**
  - `.gitignore`
  - `README.md`
  - `.env.local.example`
- **Required Changes:**
  - Verify `.gitignore` excludes `.env*.local`, `.next`, `node_modules`.
  - Test application execution without `.env.local`.
  - Update `README.md` with concise two-step local setup instructions.
  - Initialize git repository (`git init`), commit all source files, and push to GitHub.
- **Dependencies:** Git CLI.
- **Potential Risks:** Accidental commitment of `.env.local` containing real API keys.
- **Testing Strategy:** Run `git status` and `git diff --cached` before push to confirm zero secret leaks.

### Task 5: Final Submission Preparation
- **Goal:** Prepare presentation artifacts for Round 2 evaluation.
- **Required Deliverables:**
  - 3-minute video recording showcasing:
    1. Zero-key startup.
    2. Prescription scan OCR.
    3. Hands-free voice reminder announcement and voice confirmation.
    4. Tap & Speak dashboard schedule query and spoken symptom logging.
    5. Caregiver alerts and printable doctor report.
  - 6–8 slide pitch deck PDF covering problem, voice-first innovation, architecture, tech stack, and roadmap.
  - Production deployment (e.g. Vercel) with verified public accessibility.

---

# SECTION 11: BUGS AND TECHNICAL RISKS

### 11.1 Confirmed Bugs (Verified via Code Inspection and Linting)

1. **Uncaught HTTP 500 on Missing Gemini API Key in `/api/summarize-consultation` and `/api/health-insights`:**
   - *File:* `app/api/summarize-consultation/route.ts` (Line 28) and `app/api/health-insights/route.ts` (Line 30).
   - *Problem:* `process.env.GEMINI_API_KEY!` is passed directly to `fetch`. If the variable is unset or contains a placeholder, Google AI Studio rejects the call. The route catches the rejection and returns HTTP 500. Unlike `/upload`, neither the consultation page nor the caregiver page has fallback demo data on 500, showing a red error box.
2. **Unused Functions & Dead Code (38 ESLint Warnings):**
   - *File:* `app/caregiver/page.tsx` (Line 205).
   - *Problem:* `handleUpdateCarePlan` is defined but never invoked because the edit modal uses `handleSaveCarePlan`.
   - *File:* `app/consultation/page.tsx` (Line 59).
   - *Problem:* `interimTranscript` is accumulated in `rec.onresult` but never set to UI state.
   - *Files:* `app/patients/page.tsx`, `app/dashboard/page.tsx`, `app/report/page.tsx`.
   - *Problem:* Multiple unused imported Lucide icons (`Brain`, `ShieldAlert`, `VolumeX`, `CalendarDays`, etc.).
3. **Missing `useEffect` Dependencies in `ReminderEngine.tsx`:**
   - *File:* `components/ReminderEngine.tsx` (Lines 433, 535, 552).
   - *Problem:* Functions `setActiveReminders`, `setLastReminderTriggered`, `speakReminder`, and `markAsMissed` are omitted from the dependency array, triggering React Hook linter warnings.
4. **Git Repository Uninitialized:**
   - *Location:* Project root directory.
   - *Problem:* Running `git status` outputs `fatal: not a git repository (or any of the parent directories): .git`. The codebase is not currently tracked by a local git repository.

### 11.2 Potential Technical Risks

1. **Browser Speech Autoplay Restrictions:**
   - Modern browsers (Chrome 71+, Safari, Edge) block audio playback without prior user interaction. If a patient leaves the dashboard open after a page refresh without clicking anything, scheduled TTS voice announcements may be silenced by the browser.
2. **Web Speech API Availability & Regional Accent Drift:**
   - `webkitSpeechRecognition` is unavailable in Firefox and desktop Brave. Furthermore, standard speech models struggle with rapid Indian regional English accents and code-switching (Tamil-English / Hindi-English).
3. **Hourly Key Cleanup Logic in ReminderEngine:**
   - `processedKeys.current.clear()` executes only when `now.getSeconds() === 0 && now.getMinutes() === 0`. If a dose is scheduled at `00:00:00`, this simultaneous clear could trigger duplicate alerts.
4. **Single-Device Client Storage Bottleneck:**
   - Because state is stored in `localStorage`, reminders and caregiver updates only reflect on the browser/device where the action took place. True remote caregiver alerting requires a cloud backend (Supabase / Firebase / WebSockets).

---

# SECTION 12: COMMANDS AND LOCAL EXECUTION

### 12.1 Environment Requirements
- **Node.js:** v18.18.0 or v20.x+ recommended (TypeScript `@types/node: ^20`).
- **Package Manager:** `npm` (v9 or v10).
- **Operating System:** Windows, macOS, or Linux (cross-platform commands handled in scripts).

### 12.2 Available NPM Scripts (`package.json`)

| Command | Script Invocation | Action Taken |
|---|---|---|
| `npm run dev` | `node scripts/dev.js` | Inspects port 3000, terminates any process occupying port 3000, launches `npx next dev --webpack`, and opens `http://localhost:3000` in browser |
| `npm run build` | `next build` | Compiles Next.js production build and checks static types |
| `npm run start` | `next start` | Starts Next.js production server on port 3000 |
| `npm run lint` | `eslint` | Runs ESLint check across all TypeScript and React components |

### 12.3 Exact Step-by-Step Local Execution Guide

```bash
# Step 1: Install project dependencies
npm install

# Step 2: (Optional) Configure environment variables
# Note: The app will run in demo/fallback mode even without an API key
cp .env.local.example .env.local
# Add GEMINI_API_KEY=your_key_here if live Gemini API calls are desired

# Step 3: Run the development server
npm run dev

# Step 4: Open in Google Chrome for full Web Speech API support
# http://localhost:3000
```

---

# SECTION 13: IMPORTANT FILE REFERENCE INDEX

### 13.1 Feature Reference Table

| Feature / Domain | Main File | Related Files | Key Functions & Components |
|---|---|---|---|
| **Central State Store** | `context/AppContext.tsx` | `app/layout.tsx` | `AppProvider`, `useAppState`, `generateUniqueId`, `markAsTaken`, `markAsMissed`, `addMedicine`, `selectProfile` |
| **Voice Reminder Engine** | `components/ReminderEngine.tsx` | `context/AppContext.tsx`, `components/ReminderModal.tsx` | `ReminderEngine`, `speakTextWithVoice`, `getLocalizedReminder`, `getLocalizedFeedback`, `getActiveVoice`, `formatTime12h` |
| **Reminder Alert Modal** | `components/ReminderModal.tsx` | `components/ReminderEngine.tsx`, `context/AppContext.tsx` | `ReminderModal`, `handleTaken`, `handleSnooze` |
| **Daily Routine Dashboard** | `app/dashboard/page.tsx` | `components/ReminderEngine.tsx`, `context/AppContext.tsx` | `PatientDashboard`, `handleScheduleDemo`, `triggerVoiceReminder`, `renderStatusBadge` |
| **Prescription Scanner** | `app/upload/page.tsx` | `app/api/parse-prescription/route.ts`, `context/AppContext.tsx` | `PrescriptionUploadPage`, `triggerRealAnalysis`, `handleImport`, `handleFieldChange` |
| **Medicine Schedule Editor** | `app/add-medicine/page.tsx` | `components/ReminderEngine.tsx`, `context/AppContext.tsx` | `AddMedicinePage`, `AddMedicineForm`, `handleSaveReminderTime`, `handleSubmit` |
| **Caregiver Hub & Alerts** | `app/caregiver/page.tsx` | `app/api/health-insights/route.ts`, `context/AppContext.tsx` | `CaregiverDashboard`, `handleLogSymptom`, `handleGenerateInsight`, `handleSaveCarePlan`, `clearAlertsForPatient` |
| **Consultation Summarizer** | `app/consultation/page.tsx` | `app/api/summarize-consultation/route.ts`, `context/AppContext.tsx` | `ConsultationPage`, `handleToggleRecording`, `handleSummarize`, `handleSaveToProfile`, `handleLoadDemo` |
| **Printable Doctor Report** | `app/report/page.tsx` | `context/AppContext.tsx`, `components/ReminderEngine.tsx` | `DoctorReportPage`, `handlePrint`, dynamic clinical assessment state |
| **Multi-Patient Switching** | `app/patients/page.tsx` | `components/Navbar.tsx`, `context/AppContext.tsx` | `ProfilePage`, `handleSelect`, `handleSubmit`, `createProfile`, `deleteProfile` |
| **Navigation & Theming** | `components/Navbar.tsx` | `app/layout.tsx`, `app/globals.css`, `context/AppContext.tsx` | `Navbar`, `toggleTheme`, active section scroll spy, patient badge |
| **Prescription OCR API** | `app/api/parse-prescription/route.ts` | `app/upload/page.tsx` | `POST(req)`: Gemini 2.5 Flash Vision OCR parsing |
| **Consultation Summary API** | `app/api/summarize-consultation/route.ts` | `app/consultation/page.tsx` | `POST(req)`: Gemini 2.5 Flash clinical transcript summarization |
| **Health Insights API** | `app/api/health-insights/route.ts` | `app/caregiver/page.tsx` | `POST(req)`: Gemini 2.5 Flash pattern assessment on logs |

---

### 13.2 FILES THAT SHOULD NOT BE MODIFIED WITHOUT CARE

The following files form the architectural backbone of CareCompanion AI. Any breaking changes to their interfaces will cascade errors across multiple routes:

1. **`context/AppContext.tsx`**
   - *Why:* Defines all TypeScript interfaces (`Medicine`, `TrackingLog`, `ActiveReminder`, `PatientProfile`). Contains the `localStorage` self-healing database migration logic. Altering field names breaks compatibility with stored browser data and crashes downstream pages.
2. **`components/ReminderEngine.tsx`**
   - *Why:* Hosts the core background timing daemon and the Web Speech Synthesis voice resolution engine. Modifying voice mapping keys or utterance lifecycle listeners will silence voice reminders across the entire app.
3. **`components/ReminderModal.tsx`**
   - *Why:* Manages critical user interaction during active medicine alerts. Interacts directly with countdown intervals and escalation logic.
4. **`app/api/parse-prescription/route.ts`, `app/api/summarize-consultation/route.ts`, `app/api/health-insights/route.ts`**
   - *Why:* Define the JSON schema contracts between Google Gemini and the client frontend. Changing output keys without updating frontend consumers will cause silent UI rendering failures.
5. **`app/layout.tsx` & `components/Navbar.tsx`**
   - *Why:* Mount the global `AppProvider`, inject theme hydration scripts before paint to eliminate dark mode flicker, and mount the singleton `ReminderEngine` and `ReminderModal`.

---

# SECTION 14: FINAL PROJECT STATUS

### 14.1 Status Summary
1. **What is Fully Working:**
   - Multi-patient profile management with isolated medication states (`/patients`).
   - Daily routine timeline with time-of-day slots, adherence calculations, and Taken/Missed/Undo buttons (`/dashboard`).
   - Background reminder daemon polling system time and announcing reminders via Web Speech Synthesis in 10 languages (`ReminderEngine.tsx`).
   - Fullscreen reminder overlay modal with Taken and Snooze actions (`ReminderModal.tsx`).
   - Three-tier escalation sequence (Alert 1 -> Alert 2 -> Alert 3 -> Missed Dose -> Caregiver Alert).
   - Caregiver adherence monitoring, activity event timeline, and manual symptom journal (`/caregiver`).
   - One-page printable doctor report with custom print stylesheet and live notes (`/report`).
   - Speech-to-text recording of clinical consultations using browser `SpeechRecognition` (`/consultation`).
   - Light and dark theme switching with persistence.
   - Clean TypeScript compilation (0 errors) and automated dev server port conflict resolution.

2. **What is Partially Working:**
   - Prescription OCR (`/upload`): Works with Gemini API; client falls back to mock data if API fails, but server route lacks native fallback.
   - Doctor Consultation Summarization (`/consultation`): Works with live Gemini API; throws 500 error when API key is missing.
   - AI Health Insights (`/caregiver`): Works with live Gemini API; throws 500 error when API key is missing.
   - Voice Support: Voice output (TTS) supports 10 languages; voice input (STT) is only configured for `en-US` on the consultation page.

3. **What is Not Implemented:**
   - Hands-free voice confirmation ("Taken") and voice snooze ("Snooze") in `ReminderModal`.
   - Tap & Speak voice assistant on the patient dashboard.
   - Spoken medicine schedule queries ("What is my next medicine?").
   - Spoken symptom logging on the dashboard.
   - Tamil or Tanglish speech-to-text input.
   - Git repository initialization (currently untracked locally).

4. **What Needs Immediate Attention:**
   - **Task 1 (Zero-Key Fallback Mode):** Add mock fallback responses to `/api/summarize-consultation` and `/api/health-insights` so the app runs completely without an API key.
   - **Task 2 (Hands-Free Reminder Confirmation):** Add `SpeechRecognition` to `ReminderModal.tsx` after TTS finishes speaking.
   - **Task 3 (Tap & Speak Dashboard Assistant):** Add a floating microphone button to `/dashboard` for spoken schedule queries and voice symptom logging.
   - **Task 4 (Git Initialization):** Run `git init`, verify `.gitignore`, and push to a clean public GitHub repository.

5. **Safest Development Order:**
   1. `app/api/*` routes -> Add zero-key mock JSON fallbacks (eliminates 500 errors).
   2. `components/Navbar.tsx` -> Add subtle Demo Mode indicator.
   3. `components/ReminderModal.tsx` -> Wire up `SpeechRecognition` for hands-free "Taken" and "Snooze".
   4. `app/dashboard/page.tsx` -> Add Tap & Speak microphone button for schedule queries and spoken symptom entry.
   5. `git init` & commit -> Clean repository setup and push.
   6. Record 3-minute video demo and generate pitch deck PDF.

6. **Biggest Technical Risks Before Submission:**
   - Audio feedback loop if microphone activates while TTS is still speaking.
   - Browser autoplay blocking audio before the first user click.
   - Missing fallback mock data causing judges without Gemini keys to encounter API 500 errors.

---

### 14.2 Assessment of Hackathon Readiness

- **Overall Status:** Strong Architectural Foundation • Prototype Functional • Voice-First Expansion Required
- **Core Functionality:** **8.5 / 10**  
  *Justification:* UI, React Context, localStorage persistence, background reminder daemon, escalation protocol, printable doctor report, and multi-patient management are completely implemented and pass TypeScript compilation with zero errors.
- **Voice-First Readiness:** **5.0 / 10**  
  *Justification:* While voice output (TTS) is comprehensive (10 languages, natural cadence, automated announcements), voice input (STT) is currently restricted to the consultation page. The primary reminder interactions still require clicking touch buttons rather than speaking.
- **Zero-Key Readiness:** **6.0 / 10**  
  *Justification:* The app builds and serves UI without keys, and `/upload` has a client-side mock fallback. However, `/api/summarize-consultation` and `/api/health-insights` return HTTP 500 when `GEMINI_API_KEY` is omitted.
- **GitHub Readiness:** **4.0 / 10**  
  *Justification:* `.gitignore` properly excludes secrets, but the workspace root is not currently initialized as a git repository (`fatal: not a git repository`).
- **Submission Readiness:** **6.0 / 10**  
  *Justification:* Implementing the prioritized tasks (Zero-Key Fallback Mode, Hands-Free Reminder Confirmation, and Tap & Speak Dashboard Assistant) along with git initialization will bring the project to 10/10 submission readiness for Round 2.
