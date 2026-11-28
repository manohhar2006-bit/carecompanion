# CareCompanion AI

**AI-powered elder care and medication management — from prescription photo to voice reminder to caregiver alert.**

CareCompanion AI helps elderly patients and their remote family members stay on top of complex medicine schedules. A caregiver or patient photographs a doctor's prescription, the system extracts every medicine with its dosage, frequency, and timing using Gemini Vision AI, schedules personalized voice reminders, and keeps the caregiver informed through a live monitoring dashboard — all without the patient needing to type anything.

---

## Live Demo

🌐 [https://carecompanion-ai.vercel.app](https://carecompanion-ai.vercel.app)

---

## Key Features

- **AI Prescription Scanner** — Upload a photo of any handwritten or printed prescription. Gemini 2.5 Flash extracts medicine name, dosage, frequency, time of day, duration, and instructions as structured data.
- **Voice Reminder Engine** — At the scheduled time, the app speaks a friendly, personalized reminder aloud using the browser's Speech Synthesis API. Supports English, Hindi, Tamil, Telugu, Kannada, Malayalam, Bengali, Spanish, and French.
- **Missed Dose Escalation** — If a dose goes unacknowledged, the system automatically raises a caregiver alert on the dashboard.
- **Caregiver Dashboard** — Remote family members can monitor adherence percentage, taken/missed doses, and intake logs in real time.
- **Doctor Consultation Summarizer** — Records live doctor conversations using the browser's Speech Recognition API and sends the transcript to Gemini, which extracts diagnosis, instructions, medicines mentioned, risk level, and follow-up date as structured JSON.
- **AI Health Insights** — Analyzes adherence patterns and symptom logs to flag concerning trends and recommend a doctor visit when needed.
- **Pre-Visit Doctor Report** — Compiles the patient's adherence history and symptom logs into a one-page summary a doctor can review at the next appointment.
- **Multi-Patient Support** — Manage multiple patient profiles from a single caregiver account.
- **Light / Dark Mode** — Full theme system with persistent user preference.

---

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | Next.js 16 (App Router), React, TypeScript, Tailwind CSS |
| Backend | Next.js API Routes (serverless — API keys never exposed to browser) |
| AI / Vision | Google Gemini 2.5 Flash (gemini-2.5-flash) |
| Speech-to-Text | Groq Whisper (whisper-large-v3) via `/api/transcribe-voice` + Web Speech fallback |
| Voice Output | Browser Web Speech Synthesis API |
| Audio Capture | Browser MediaDevices API, MediaRecorder, AudioContext AnalyserNode |
| Persistence | Browser localStorage (MVP stage) |
| Deployment | Vercel |

---

## Architecture

![CareCompanion AI — System Architecture](architecture_diagram.png)

The system is built around serverless Next.js API routes, keeping all API keys secure on the server:

- `/api/transcribe-voice` — receives real microphone audio Blob (multipart/form-data), calls Groq Whisper (`whisper-large-v3`), returns transcribed text for safety-evaluated medicine confirmation
- `/api/parse-prescription` — receives prescription image, calls Gemini Vision, returns structured medicine list
- `/api/summarize-consultation` — receives live consultation transcript, calls Gemini, returns structured clinical summary
- `/api/health-insights` — receives adherence + symptom logs, calls Gemini, returns risk level and recommendation

All routes run server-side so neither `GROQ_API_KEY` nor `GEMINI_API_KEY` is ever exposed to the client browser. Structured JSON output flows into React Context state, which drives the reminder engine, caregiver dashboard, and doctor report.

---

## Run with Docker Compose

The easiest, one-command way to run CareCompanion AI is with Docker Compose. **No API key or `.env` file is required to start and test the application.**

### Prerequisites
- Docker Engine / Docker Desktop (v20.10+ recommended)
- Docker Compose v2+ (uses `docker-compose.yml`)

### 1. Launch with One-Command Startup
Run the following command from the project root directory:

```bash
docker compose up --build
```

Docker will build the multi-stage production image using Node.js 20 Alpine and Next.js standalone output, then launch the container exposing port 3000.

### 2. Access the Application
Once the container starts, open your browser and navigate to:

👉 **[http://localhost:3000](http://localhost:3000)**

### Zero-Key Startup Guarantee
CareCompanion AI starts cleanly out of the box **without any `.env` file or API keys**:
- **Fully Functional Without Keys**: Interactive dashboard, patient profiles (Mr. Ramesh, Mrs. Kamla), manual medicine scheduling and editing, active reminders, browser speech synthesis (Web Speech TTS in 9 languages), snooze/taken workflows, caregiver adherence tracking, symptom diaries, and pre-visit doctor reports.
- **Graceful Degradation for AI Features**: When `GEMINI_API_KEY` or `GROQ_API_KEY` is not provided, the application never crashes. Missing keys return clean HTTP 503 status codes (`GEMINI_API_KEY_MISSING` and `GROQ_API_KEY_MISSING`) with explicit user-facing guidance. The reminder popup falls back cleanly to browser SpeechRecognition where available, and all touch buttons remain 100% operational. No fake AI transcripts or synthetic hallucinations are generated.

### (Optional) Configuring API Keys
API keys are completely optional for startup and can be added later whenever you wish to enable live AI features (prescription OCR, consultation summarizer, health insights, or Groq Whisper speech-to-text):

Create a local `.env` file based on `.env.example`:
```bash
cp .env.example .env
```
Edit `.env` with your real keys:
```env
GEMINI_API_KEY=your_actual_gemini_api_key
GROQ_API_KEY=your_actual_groq_api_key
```
Then start the container:
```bash
docker compose up --build
```

To stop the container:
```bash
docker compose down
```

---

## Getting Started (Local Node.js Development)

### 1. Clone the repository
```bash
git clone https://github.com/manohhar2006-bit/carecompanion.git
cd carecompanion
```

### 2. Install dependencies
```bash
npm install
```

### 3. Configure environment variables
```bash
cp .env.local.example .env.local
```
Open `.env.local` and optionally add your API keys:
```env
# Optional: Google Gemini API (for prescription OCR, consultation summarizer, health insights)
GEMINI_API_KEY=your_gemini_api_key_here

# Optional: Groq Speech-to-Text API (for Whisper Large v3 voice capture)
GROQ_API_KEY=your_groq_api_key_here
```
> Get a Gemini API key at [https://aistudio.google.com](https://aistudio.google.com)  
> Get a Groq API key at [https://console.groq.com/keys](https://console.groq.com/keys)

### 4. Run the development server
```bash
npm run dev
```
Open [http://localhost:3000](http://localhost:3000) in your browser.

---

## How the AI Pipeline Works

When a user uploads a prescription image, the frontend sends it to `/api/parse-prescription`, which passes it to Gemini 2.5 Flash as inline image data with a JSON-schema-constrained prompt. The model returns a structured array of medicines with name, dosage, frequency, time-of-day, exact reminder time, duration, and notes — no further parsing needed.

The consultation summarizer works similarly: the browser's SpeechRecognition API transcribes the live conversation, the transcript is sent to `/api/summarize-consultation`, and Gemini returns structured JSON with diagnosis, instructions, action items, risk level, and follow-up date.

The health insights engine at `/api/health-insights` receives missed-dose count, on-time count, and recent symptom logs, and returns a risk level, plain-language pattern summary, and actionable recommendation.

All three API routes enforce `response_mime_type: application/json` so output is consumed directly by the UI without any parsing logic.

---

## What's Real vs. Simulated

| Feature | Status | Notes |
|---|---|---|
| Prescription OCR | ✅ Real | Live Gemini 2.5 Flash vision call |
| Voice Reminders | ✅ Real | Browser Speech Synthesis API |
| Consultation Summarizer | ✅ Real | Live Gemini call on real transcript |
| Health Insights | ✅ Real | Live Gemini call on adherence + symptom data |
| Caregiver Alerts | ⚠️ Simulated | In-app only — no Twilio/SMS integration yet |
| Data Persistence | ⚠️ Simulated | Browser localStorage — single device only |
| Doctor Report Narrative | ⚠️ Partial | Uses real data but template-based text |
| Multi-device Sync | ❌ Not built | Planned with Firebase/Supabase |

---

## Sample Demo Data

The app includes seeded demo patient profiles (Mr. Ramesh, Mrs. Kamla) and a sample consultation transcript so you can test all features immediately without needing a real prescription or microphone.

---

## Future Scope

- Real-time caregiver SMS / WhatsApp alerts via Twilio
- Personalized voice reminders using family-recorded audio
- Multi-device sync via Firebase or Supabase
- Drug interaction and dosage safety validation against clinical data sources
- Emergency doctor contact integration
- Automatic medicine refill reminders

---

*Built solo as a 3rd year B.Tech CSE student at VIT Chennai for InnovateZ 2026.*
