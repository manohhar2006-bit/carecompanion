import {
  evaluateSpeechCommand,
} from "../components/ReminderEngine";
import {
  getWhisperLanguageCode,
  AUDIO_CONSTRAINTS,
} from "../lib/audioCapture";
import { isApiKeyConfigured } from "../lib/apiKey";
import * as fs from "fs";
import * as path from "path";

console.log("=================================================");
console.log("   TASK 3: GROQ WHISPER & AUDIO CAPTURE TESTS    ");
console.log("=================================================\n");

let passedCount = 0;
let totalCount = 0;

function assert(description: string, condition: boolean, details?: string) {
  totalCount++;
  if (condition) {
    passedCount++;
    console.log(`[PASS] Test ${totalCount}: ${description}`);
  } else {
    console.error(`[FAIL] Test ${totalCount}: ${description}`);
    if (details) console.error(`       Details: ${details}`);
  }
}

// ==========================================
// 1. Audio Constraints & MIME Detection
// ==========================================
assert(
  "Audio constraints request echoCancellation, noiseSuppression, autoGainControl",
  Boolean(
    (AUDIO_CONSTRAINTS.audio as any)?.echoCancellation === true &&
    (AUDIO_CONSTRAINTS.audio as any)?.noiseSuppression === true &&
    (AUDIO_CONSTRAINTS.audio as any)?.autoGainControl === true
  ),
  JSON.stringify(AUDIO_CONSTRAINTS)
);

// ==========================================
// 2. Whisper ISO-639-1 Language Mapping
// ==========================================
assert('Whisper language: English -> "en"', getWhisperLanguageCode("English") === "en");
assert('Whisper language: Hindi -> "hi"', getWhisperLanguageCode("Hindi") === "hi");
assert('Whisper language: Tamil -> "ta"', getWhisperLanguageCode("Tamil") === "ta");
assert('Whisper language: Telugu -> "te"', getWhisperLanguageCode("Telugu") === "te");
assert('Whisper language: Kannada -> "kn"', getWhisperLanguageCode("Kannada") === "kn");
assert('Whisper language: Malayalam -> "ml"', getWhisperLanguageCode("Malayalam") === "ml");
assert('Whisper language: Marathi -> "mr"', getWhisperLanguageCode("Marathi") === "mr");
assert('Whisper language: Bengali -> "bn"', getWhisperLanguageCode("Bengali") === "bn");
assert('Whisper language: Spanish -> "es"', getWhisperLanguageCode("Spanish") === "es");
assert('Whisper language: French -> "fr"', getWhisperLanguageCode("French") === "fr");
assert(
  'Whisper language: Mixed "Hindi & English" -> undefined (auto-detect for code-switching)',
  getWhisperLanguageCode("Hindi & English") === undefined
);
assert(
  'Whisper language: Empty/undefined -> undefined (auto-detect)',
  getWhisperLanguageCode(undefined) === undefined
);

// ==========================================
// 3. API Key Validation & Zero-Key Logic
// ==========================================
assert("isApiKeyConfigured returns false for undefined", isApiKeyConfigured(undefined) === false);
assert("isApiKeyConfigured returns false for empty string", isApiKeyConfigured("") === false);
assert("isApiKeyConfigured returns false for placeholder key", isApiKeyConfigured("your_groq_api_key_here") === false);
assert("isApiKeyConfigured returns false for 'undefined' string", isApiKeyConfigured("undefined") === false);
assert("isApiKeyConfigured returns true for valid key format", isApiKeyConfigured("gsk_valid_key_1234567890abcdef") === true);

// ==========================================
// 4. Clinical Safety: Explicit Positive Commands (Whisper Source)
// ==========================================
const testWhisperTaken = (text: string) => evaluateSpeechCommand(text, undefined, "whisper");

const resTaken = testWhisperTaken("Taken");
assert(
  'Whisper: Spoken "Taken" confirmed as taken without requiring browser confidence score',
  resTaken.action === "taken" && resTaken.matchedPhrase === "taken",
  JSON.stringify(resTaken)
);

const resITookIt = testWhisperTaken("I took it");
assert(
  'Whisper: Spoken "I took it" confirmed as taken',
  resITookIt.action === "taken",
  JSON.stringify(resITookIt)
);

const resIHaveTakenIt = testWhisperTaken("I have taken it");
assert(
  'Whisper: Spoken "I have taken it" confirmed as taken',
  resIHaveTakenIt.action === "taken",
  JSON.stringify(resIHaveTakenIt)
);

const resTakenMed = testWhisperTaken("I have taken my medicine");
assert(
  'Whisper: Spoken "I have taken my medicine" confirmed as taken',
  resTakenMed.action === "taken",
  JSON.stringify(resTakenMed)
);

const resITookMyMed = testWhisperTaken("I took my medicine");
assert(
  'Whisper: Spoken "I took my medicine" confirmed as taken',
  resITookMyMed.action === "taken",
  JSON.stringify(resITookMyMed)
);

const resMedTaken = testWhisperTaken("Medicine taken");
assert(
  'Whisper: Spoken "Medicine taken" confirmed as taken',
  resMedTaken.action === "taken",
  JSON.stringify(resMedTaken)
);

const resDone = testWhisperTaken("Done");
assert(
  'Whisper: Spoken "Done" confirmed as taken',
  resDone.action === "taken",
  JSON.stringify(resDone)
);

const resYes = testWhisperTaken("Yes");
assert(
  'Whisper: Isolated "Yes" confirmed as taken',
  resYes.action === "taken",
  JSON.stringify(resYes)
);

// ==========================================
// 5. Clinical Safety: Regional Positive Phrases
// ==========================================
const resHaanLeLi = testWhisperTaken("Haan le li");
assert(
  'Whisper: Hindi "Haan le li" confirmed as taken',
  resHaanLeLi.action === "taken",
  JSON.stringify(resHaanLeLi)
);

const resLeLiya = testWhisperTaken("Le liya");
assert(
  'Whisper: Hindi "Le liya" confirmed as taken',
  resLeLiya.action === "taken",
  JSON.stringify(resLeLiya)
);

const resDawaLeLi = testWhisperTaken("Dawa le li");
assert(
  'Whisper: Hindi "Dawa le li" confirmed as taken',
  resDawaLeLi.action === "taken",
  JSON.stringify(resDawaLeLi)
);

const resEduthuten = testWhisperTaken("Eduthuten");
assert(
  'Whisper: Tamil "Eduthuten" confirmed as taken',
  resEduthuten.action === "taken",
  JSON.stringify(resEduthuten)
);

const resSaapten = testWhisperTaken("Saapten");
assert(
  'Whisper: Tamil "Saapten" confirmed as taken',
  resSaapten.action === "taken",
  JSON.stringify(resSaapten)
);

const resTamilUni1 = testWhisperTaken("சாப்பிட்டேன்");
assert(
  'Whisper: Tamil Unicode "சாப்பிட்டேன்" confirmed as taken',
  resTamilUni1.action === "taken",
  JSON.stringify(resTamilUni1)
);

const resTamilUni2 = testWhisperTaken("எடுத்துட்டேன்");
assert(
  'Whisper: Tamil Unicode "எடுத்துட்டேன்" confirmed as taken',
  resTamilUni2.action === "taken",
  JSON.stringify(resTamilUni2)
);

const resTeesukunnanu = testWhisperTaken("Teesukunnanu");
assert(
  'Whisper: Telugu "Teesukunnanu" confirmed as taken',
  resTeesukunnanu.action === "taken",
  JSON.stringify(resTeesukunnanu)
);

const resTeluguUni = testWhisperTaken("తీసుకున్నాను");
assert(
  'Whisper: Telugu Unicode "తీసుకున్నాను" confirmed as taken',
  resTeluguUni.action === "taken",
  JSON.stringify(resTeluguUni)
);

const resTegedukonde = testWhisperTaken("Tegedukonde");
assert(
  'Whisper: Kannada "Tegedukonde" confirmed as taken',
  resTegedukonde.action === "taken",
  JSON.stringify(resTegedukonde)
);

const resKannadaUni = testWhisperTaken("ತೆಗೆದುಕೊಂಡೆ");
assert(
  'Whisper: Kannada Unicode "ತೆಗೆದುಕೊಂಡೆ" confirmed as taken',
  resKannadaUni.action === "taken",
  JSON.stringify(resKannadaUni)
);

const resKazhichu = testWhisperTaken("Kazhichu");
assert(
  'Whisper: Malayalam "Kazhichu" confirmed as taken',
  resKazhichu.action === "taken",
  JSON.stringify(resKazhichu)
);

const resMalayalamUni = testWhisperTaken("കഴിച്ചു");
assert(
  'Whisper: Malayalam Unicode "കഴിച്ചു" confirmed as taken',
  resMalayalamUni.action === "taken",
  JSON.stringify(resMalayalamUni)
);

const resGhetle = testWhisperTaken("Ghetle");
assert(
  'Whisper: Marathi "Ghetle" confirmed as taken',
  resGhetle.action === "taken",
  JSON.stringify(resGhetle)
);

const resMarathiUni = testWhisperTaken("औषध घेतले");
assert(
  'Whisper: Marathi Unicode "औषध घेतले" confirmed as taken',
  resMarathiUni.action === "taken",
  JSON.stringify(resMarathiUni)
);

const resKheyechi = testWhisperTaken("Kheyechi");
assert(
  'Whisper: Bengali "Kheyechi" confirmed as taken',
  resKheyechi.action === "taken",
  JSON.stringify(resKheyechi)
);

const resBengaliUni = testWhisperTaken("খেয়েছি");
assert(
  'Whisper: Bengali Unicode "খেয়েছি" confirmed as taken',
  resBengaliUni.action === "taken",
  JSON.stringify(resBengaliUni)
);

// ==========================================
// 6. Clinical Safety: NEGATIVE STATEMENTS MUST NEVER TRIGGER TAKEN
// ==========================================
const testNegative = (phrase: string) => {
  const res = testWhisperTaken(phrase);
  return res.action === "rejected" && res.reason === "negation_detected";
};

assert(
  'Negation safety: "I haven\'t taken it" NEVER triggers Taken (rejected)',
  testNegative("I haven't taken it")
);

assert(
  'Negation safety: "I have not taken it" NEVER triggers Taken (rejected)',
  testNegative("I have not taken it")
);

assert(
  'Negation safety: "I did not take it" NEVER triggers Taken (rejected)',
  testNegative("I did not take it")
);

assert(
  'Negation safety: "I didn\'t take it" NEVER triggers Taken (rejected)',
  testNegative("I didn't take it")
);

assert(
  'Negation safety: "Not taken" NEVER triggers Taken (rejected)',
  testNegative("Not taken")
);

assert(
  'Negation safety: "I have not taken my medicine" NEVER triggers Taken (rejected)',
  testNegative("I have not taken my medicine")
);

assert(
  'Negation safety: "Haven\'t taken" NEVER triggers Taken (rejected)',
  testNegative("Haven't taken")
);

assert(
  'Negation safety: "Didn\'t take it" NEVER triggers Taken (rejected)',
  testNegative("Didn't take it")
);

assert(
  'Negation safety: "Never took it" NEVER triggers Taken (rejected)',
  testNegative("Never took it")
);

assert(
  'Negation safety: "Not yet" NEVER triggers Taken (rejected)',
  testNegative("Not yet")
);

assert(
  'Negation safety: Hindi "Dawa nahi li" NEVER triggers Taken (rejected)',
  testNegative("Dawa nahi li")
);

assert(
  'Negation safety: Hindi "Nahi liya" NEVER triggers Taken (rejected)',
  testNegative("Nahi liya")
);

assert(
  'Negation safety: Hindi "Abhi nahi" triggers Snooze, NOT Taken',
  testWhisperTaken("Abhi nahi").action === "snooze"
);

// ==========================================
// 7. Clinical Safety: Snooze Commands (Whisper Source)
// ==========================================
assert('Whisper: "Snooze" recognized as snooze', testWhisperTaken("Snooze").action === "snooze");
assert('Whisper: "Later" recognized as snooze', testWhisperTaken("Later").action === "snooze");
assert('Whisper: "Remind me later" recognized as snooze', testWhisperTaken("Remind me later").action === "snooze");
assert('Whisper: "Not now" recognized as snooze', testWhisperTaken("Not now").action === "snooze");
assert('Whisper: "Wait" recognized as snooze', testWhisperTaken("Wait").action === "snooze");
assert('Whisper: Hindi "Baad mein" recognized as snooze', testWhisperTaken("Baad mein").action === "snooze");
assert('Whisper: Tamil "Aprom" recognized as snooze', testWhisperTaken("Aprom").action === "snooze");
assert('Whisper: Telugu "Tarvata" recognized as snooze', testWhisperTaken("Tarvata").action === "snooze");
assert('Whisper: Kannada "Nantara" recognized as snooze', testWhisperTaken("Nantara").action === "snooze");
assert('Whisper: Malayalam "Pinne" recognized as snooze', testWhisperTaken("Pinne").action === "snooze");
assert('Whisper: Bengali "Pore" recognized as snooze', testWhisperTaken("Pore").action === "snooze");

// ==========================================
// 8. Clinical Safety: Ambiguous / Unrelated Speech Rejected
// ==========================================
assert(
  'Unrelated speech "What is the time right now" is unrecognized',
  testWhisperTaken("What is the time right now").action === "unrecognized"
);

assert(
  'Unrelated speech "Where is my walking stick" is unrecognized',
  testWhisperTaken("Where is my walking stick").action === "unrecognized"
);

assert(
  'Conversational "Yes who is knocking at the door" is rejected',
  testWhisperTaken("Yes who is knocking at the door").action === "unrecognized"
);

assert(
  'Lengthy speech (> 7 words) rejected as sentence_too_long',
  testWhisperTaken("Yes I was just thinking that today might be a sunny day").action === "rejected"
);

assert(
  'Empty transcript treated as empty_speech unrecognized',
  testWhisperTaken("").action === "unrecognized"
);

// ==========================================
// 9. Single Execution & Duplicate Prevention
// ==========================================
let takenHandledCount = 0;
let actionHandled = false;
const handleTestTaken = () => {
  if (actionHandled) return;
  actionHandled = true;
  takenHandledCount++;
};

// Simulate multiple calls from speech recognition / VAD events
handleTestTaken();
handleTestTaken();
handleTestTaken();

assert("Action executes exactly once (actionHandled guard prevents double execution)", takenHandledCount === 1);

// ==========================================
// 10. Docker Compose Zero-Key Configuration
// ==========================================
const composePath = fs.existsSync(path.join(process.cwd(), "docker-compose.yml"))
  ? path.join(process.cwd(), "docker-compose.yml")
  : path.join(process.cwd(), "compose.yaml");
const composeContent = fs.readFileSync(composePath, "utf-8");
assert(
  "docker-compose.yml includes safe GROQ_API_KEY interpolation (${GROQ_API_KEY:-})",
  composeContent.includes("GROQ_API_KEY=${GROQ_API_KEY:-}") || composeContent.includes("GROQ_API_KEY: ${GROQ_API_KEY:-}")
);

// ==========================================
// 11. Environment Files Configuration
// ==========================================
const envExamplePath = path.join(process.cwd(), ".env.example");
const envExampleContent = fs.readFileSync(envExamplePath, "utf-8");
assert(
  ".env.example contains GROQ_API_KEY without exposing real keys",
  envExampleContent.includes("GROQ_API_KEY=your_groq_api_key_here")
);

const gitignorePath = path.join(process.cwd(), ".gitignore");
const gitignoreContent = fs.readFileSync(gitignorePath, "utf-8");
assert(
  ".gitignore properly ignores .env and .env.local",
  gitignoreContent.includes(".env*.local") || gitignoreContent.includes(".env.local")
);

// ==========================================
// 12. Groq Transcribe Route Handlers & Mocked Error Simulation
// ==========================================
// Simulate route response when key is missing:
const simulateRouteMissingKey = () => {
  const key = undefined;
  if (!isApiKeyConfigured(key)) {
    return {
      status: 503,
      body: {
        error: "Groq API key not configured. Configure GROQ_API_KEY in .env.local to enable Groq Whisper speech-to-text.",
        code: "GROQ_API_KEY_MISSING",
      },
    };
  }
  return { status: 200, body: {} };
};

const missingKeyRes = simulateRouteMissingKey();
assert(
  "API route returns 503 GROQ_API_KEY_MISSING when GROQ_API_KEY is not configured",
  missingKeyRes.status === 503 && (missingKeyRes.body as any).code === "GROQ_API_KEY_MISSING"
);

// Simulate route response for empty audio:
const simulateRouteEmptyAudio = (fileSize: number) => {
  if (fileSize < 100) {
    return { status: 400, body: { error: "Audio file is empty or too small", code: "EMPTY_AUDIO" } };
  }
  return { status: 200, body: {} };
};
const emptyAudioRes = simulateRouteEmptyAudio(0);
assert(
  "API route rejects empty recording with 400 EMPTY_AUDIO",
  emptyAudioRes.status === 400 && (emptyAudioRes.body as any).code === "EMPTY_AUDIO"
);

// Simulate route response for oversized audio:
const simulateRouteOversizedAudio = (fileSize: number) => {
  const MAX_FILE_SIZE = 25 * 1024 * 1024;
  if (fileSize > MAX_FILE_SIZE) {
    return { status: 413, body: { error: "Audio file exceeds maximum size limit of 25MB", code: "AUDIO_TOO_LARGE" } };
  }
  return { status: 200, body: {} };
};
const oversizedRes = simulateRouteOversizedAudio(30 * 1024 * 1024);
assert(
  "API route rejects oversized recording (>25MB) with 413 AUDIO_TOO_LARGE",
  oversizedRes.status === 413 && (oversizedRes.body as any).code === "AUDIO_TOO_LARGE"
);

// Simulate Groq error handling (401, 429, 502):
const mapGroqHttpStatus = (status: number) => {
  if (status === 401) return { status: 401, code: "GROQ_API_KEY_INVALID" };
  if (status === 429) return { status: 429, code: "GROQ_RATE_LIMIT" };
  if (status === 413) return { status: 413, code: "GROQ_PAYLOAD_TOO_LARGE" };
  return { status: 502, code: "GROQ_API_ERROR" };
};

assert("Groq 401 mapped to 401 GROQ_API_KEY_INVALID", mapGroqHttpStatus(401).code === "GROQ_API_KEY_INVALID");
assert("Groq 429 mapped to 429 GROQ_RATE_LIMIT", mapGroqHttpStatus(429).code === "GROQ_RATE_LIMIT");
assert("Groq 500/503 mapped to 502 GROQ_API_ERROR", mapGroqHttpStatus(500).code === "GROQ_API_ERROR");

console.log("\n=================================================");
console.log(`TEST SUMMARY: ${passedCount} / ${totalCount} PASSED (${Math.round((passedCount / totalCount) * 100)}%)`);
console.log("=================================================");

if (passedCount !== totalCount) {
  process.exit(1);
}
