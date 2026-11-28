# CareCompanion AI

**AI-powered elder care and medication management — from prescription photo to voice reminder to caregiver awareness.**

CareCompanion AI is a voice-first medication management prototype designed to help elderly patients and their family caregivers manage recurring medication schedules.

Patients or caregivers can upload a prescription image, review the medicines extracted using Gemini Vision AI, create medication schedules, and receive personalized voice reminders. Patients can acknowledge or snooze reminders using on-screen controls or supported voice input. Caregivers can view medication adherence and in-app alerts through the caregiver dashboard on the same device.

The goal is to reduce the effort involved in remembering medicines, recording doses, and preparing information for doctor visits.

---

## Live Demo

🌐 [CareCompanion AI](https://carecompanion-alpha.vercel.app)

**GitHub Repository:**  
https://github.com/manohhar2006-bit/carecompanion

---

## Key Features

- **AI Prescription Scanner** — Upload a prescription image. Gemini 2.5 Flash Vision extracts available medicine details, including medicine name, dosage, frequency, timing, duration, and instructions. Users can review and edit extracted details before saving them.

- **Voice Reminder Engine** — The application speaks personalized medication reminders at scheduled times using the browser's Web Speech Synthesis API. Configured language mappings include English, Hindi, Tamil, Telugu, Kannada, Malayalam, Marathi, Bengali, Spanish, and French. Available voices and pronunciation depend on the browser and operating system.

- **Hands-Free Voice Acknowledgement** — Patients can respond to a reminder using their microphone. The application captures audio and, when a Groq API key is configured, sends it to Groq Whisper (`whisper-large-v3`) for transcription. Browser Speech Recognition is used as a fallback where supported. Manual Taken and Snooze controls remain available.

- **Missed Dose Escalation** — Unacknowledged reminders can progress through reminder attempts and generate an in-app caregiver alert.

- **Caregiver Dashboard** — Displays medication adherence information, taken and missed doses, intake history, and in-app alerts. In the current MVP, patient and caregiver views use the same browser's locally stored data; remote caregiver access and cross-device synchronization are not implemented.

- **Doctor Consultation Summarizer** — Uses the browser's Speech Recognition API to transcribe a consultation where supported. Users can review the transcript and submit it to Gemini for a structured summary containing diagnosis, instructions, medicines mentioned, risk information, and follow-up details.

- **AI Health Insights** — Analyzes available medication adherence information and symptom logs to identify patterns and provide informational guidance. It is not a medical diagnosis or a substitute for professional medical advice.

- **Pre-Visit Doctor Report** — Compiles available medication adherence history and symptom logs into a printable report for discussion during a doctor appointment. The report's narrative is template-based.

- **Multiple Patient Profiles** — Supports managing multiple demo patient profiles within the application on the same browser.

- **Light / Dark Mode** — Theme system with persistent user preference.

---

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | Next.js 16.2.9, React 19, TypeScript 5 |
| Styling | Tailwind CSS v4 |
| Backend | Next.js App Router API Routes |
| AI / Vision | Google Gemini 2.5 Flash |
| Speech-to-Text | Groq Whisper Large v3 |
| Speech Fallback | Browser Web Speech Recognition API |
| Voice Output | Browser Web Speech Synthesis API |
| Audio Capture | MediaDevices API, MediaRecorder, AudioContext |
| State Management | React Context |
| Persistence | Browser localStorage (MVP) |
| Containerization | Docker, Docker Compose |
| Runtime | Node.js 20 Alpine |
| Deployment | Vercel (demo deployment) |

---

## Architecture

![CareCompanion AI — System Architecture](architecture_diagram.png)

The application uses Next.js API routes to keep third-party API keys on the server rather than exposing them in browser code.

### API Routes

| Endpoint | Responsibility |
|---|---|
| `/api/parse-prescription` | Receives a prescription image and requests structured medicine extraction from Gemini Vision. |
| `/api/transcribe-voice` | Receives microphone audio and requests transcription from Groq Whisper. |
| `/api/summarize-consultation` | Sends a reviewed consultation transcript to Gemini for structured summarization. |
| `/api/health-insights` | Sends available adherence and symptom information to Gemini for pattern analysis. |

Structured results are passed into the application's React Context state. That state drives medication schedules, reminder behavior, caregiver views, and the printable doctor report.

API keys are read by server-side routes. They should be configured as environment variables and must never be committed to GitHub.

---

## Run with Docker Compose

Docker Compose provides a one-command way to build and run CareCompanion AI.

**No `.env` file or API keys are required to launch the core application.** AI features that depend on external providers require their corresponding API keys.

### Prerequisites

- Docker Desktop or Docker Engine
- Docker Compose v2 or later

### 1. Clone the repository

```bash
git clone https://github.com/manohhar2006-bit/carecompanion.git
cd carecompanion
```

### 2. Start the application

Run this command from the project root:

```bash
docker compose up --build
```

Docker Compose uses `docker-compose.yml` to build the multi-stage production image and start the application.

The Docker configuration:

- Uses Node.js 20 Alpine.
- Installs dependencies with `npm ci`.
- Builds the Next.js application using Webpack in the Docker build environment.
- Uses Next.js standalone output for the production runtime.
- Runs the application as a non-root user.
- Maps host port `3000` to container port `3000`.
- Listens on `0.0.0.0:3000` inside the container.
- Allows Gemini and Groq API keys to be omitted at startup.

### 3. Open the application

Once the container is running, visit:

**http://localhost:3000**

### Docker Verification

The following checks have been performed in the development environment:

| Check | Result |
|---|---|
| `docker compose config --quiet` | Passed |
| `docker compose build` | Passed |
| `docker compose up -d` | Passed |
| Container status using `docker compose ps` | Running |
| Port mapping `3000:3000` | Confirmed |
| Homepage HTTP response | 200 OK |
| Next.js production server startup | Ready |

The successful Docker build and local HTTP 200 response confirm that the application can be built into a container and served through the configured port.

### 4. Stop the application

```bash
docker compose down
```

### Optional: Configure API Keys

Gemini and Groq keys are optional for starting the application. To enable their respective AI features, create a local `.env` file using the example:

```bash
cp .env.example .env
```

Add your actual keys to the local file:

```env
GEMINI_API_KEY=your_actual_gemini_api_key
GROQ_API_KEY=your_actual_groq_api_key
```

Restart the application:

```bash
docker compose up --build
```

Never commit `.env` or `.env.local` files containing real credentials.

If an API key is missing, the relevant API route returns a clear configuration error instead of generating a fake AI result.

---

## Getting Started Without Docker

For local development, Node.js 20 or later is recommended.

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

Copy the example file.

**Windows PowerShell:**

```powershell
Copy-Item .env.local.example .env.local
```

**macOS / Linux:**

```bash
cp .env.local.example .env.local
```

Add your keys when you want to use the corresponding AI features:

```env
GEMINI_API_KEY=your_gemini_api_key_here
GROQ_API_KEY=your_groq_api_key_here
```

Get API keys from:

- Gemini: https://aistudio.google.com/
- Groq: https://console.groq.com/keys

### 4. Start the development server

```bash
npm run dev
```

Open:

http://localhost:3000

---

## How the AI Pipeline Works

### 1. Prescription Processing

The user uploads a prescription image through the application. The frontend sends it to `/api/parse-prescription`, which forwards the image to Gemini 2.5 Flash Vision.

The model extracts available medicine details into structured data. The user can review and correct the extracted information before creating a medication schedule.

### 2. Medication Scheduling and Voice Reminders

The application stores medication schedules in its shared React Context state and persists relevant data in browser localStorage.

The reminder engine checks scheduled medication times and uses browser speech synthesis to announce reminders.

Patients can mark doses as Taken or Snooze using the reminder controls.

### 3. Hands-Free Voice Confirmation

When a reminder is announced, the application can activate microphone capture after the voice announcement finishes.

The captured audio is sent to `/api/transcribe-voice` when Groq is configured. Groq Whisper returns transcribed text, which the application evaluates for a supported Taken or Snooze response.

When Groq is unavailable or not configured, browser Speech Recognition can be used where supported. Manual reminder controls remain available.

### 4. Consultation Summarization

The browser's Speech Recognition API transcribes a doctor consultation where supported. The user can review the transcript before submitting it to `/api/summarize-consultation`.

Gemini processes the transcript and returns a structured consultation summary.

### 5. Health Insights

The `/api/health-insights` endpoint sends available adherence information and symptom logs to Gemini. The response provides a summary of observed patterns and informational guidance.

These insights are not a clinical diagnosis.

---

## What's Real vs. Simulated?

Transparency is important. CareCompanion AI is a working prototype, not a complete production healthcare platform.

| Feature | Status | Implementation / Limitation |
|---|---|---|
| Prescription OCR | Implemented | Live Gemini Vision API integration; extracted details require user review. |
| Voice reminders | Implemented | Browser Web Speech Synthesis API. |
| Voice acknowledgement | Implemented | Microphone capture with Groq Whisper and browser fallback where supported; manual controls remain available. |
| Missed-dose escalation | Implemented | Reminder attempts and in-app alerts. |
| Caregiver alerts | Partial | In-app only; no SMS, WhatsApp, or external push notification integration. |
| Caregiver dashboard | Implemented | Displays locally available patient and adherence information. |
| Data persistence | Limited | Browser localStorage; data is not synchronized between devices. |
| Consultation summarizer | Implemented | Browser speech transcription and Gemini-based structured summarization. |
| Health insights | Implemented | Gemini-based informational analysis of available adherence and symptom data. |
| Doctor report | Partial | Uses available patient data with template-based narrative. |
| Multi-device synchronization | Not implemented | Planned for a future version using a backend database. |
| Authentication and production access control | Not implemented | Not suitable for managing real patient accounts in production. |

---

## Sample Demo Data

The application includes seeded demo patient profiles:

- Mr. Ramesh
- Mrs. Kamla

A sample consultation transcript is also available to demonstrate the consultation workflow without requiring a real doctor conversation.

The sample records are for demonstration purposes only and are not real patient data.

---

## Important Limitations and Safety

- CareCompanion AI is a prototype for medication organization and caregiver awareness. It is not a medical device.
- AI-extracted prescription details must be checked by the patient or a caregiver against the original prescription before use.
- The application does not independently verify medicine interactions, dosage safety, or treatment suitability.
- Health insights and consultation summaries should be reviewed by a qualified healthcare professional.
- Voice recognition accuracy depends on microphone quality, browser support, background noise, language, and available speech models.
- Browser reminders depend on the application running in a supported browser environment. They are not a guaranteed background notification service.
- Current data persistence is local to the browser and device. There is no secure remote patient database or cross-device synchronization.
- When configured, prescription images, audio, or consultation and health information may be sent to Google Gemini or Groq to provide the requested AI functionality. Users should understand this data flow before entering real patient information.

---

## Future Scope

- Remote caregiver synchronization through Firebase or Supabase.
- Secure authentication and role-based access for patients and caregivers.
- SMS, WhatsApp, and push notifications for missed medication alerts.
- Personalized voice reminders using family-recorded audio.
- Stronger prescription validation and medication safety checks using reliable clinical data sources.
- Emergency contact and escalation workflows.
- Automated medicine refill reminders.
- Improved privacy, security, and production healthcare compliance.

---

## Project

**CareCompanion AI** was built as a solo prototype for InnovateZ 2026.

**Team:** Leela's Team  
**Team Lead:** Leela Manohhar Prattipati  
**Participation:** Solo  
**Education:** B.Tech Computer Science and Engineering, VIT Chennai

**GitHub:** https://github.com/manohhar2006-bit/carecompanion
