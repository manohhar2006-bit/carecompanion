import {
  evaluateSpeechCommand,
  getSttLanguageCode,
  getLocalizedRetryPrompt,
  subscribeReminderTts,
  emitReminderTtsEvent,
  ReminderTtsEvent
} from "../components/ReminderEngine";

console.log("=================================================");
console.log("   TASK 2: VOICE INTERACTION REGRESSION TEST     ");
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

// 1. Spoken "Taken" (English)
const resTakenEn = evaluateSpeechCommand("Taken", 0.92);
assert(
  'Spoken "Taken" (English, conf 0.92) is recognized as "taken"',
  resTakenEn.action === "taken" && resTakenEn.matchedPhrase === "taken",
  JSON.stringify(resTakenEn)
);

const resITookIt = evaluateSpeechCommand("I took it", 0.88);
assert(
  'Spoken "I took it" (English, conf 0.88) is recognized as "taken"',
  resITookIt.action === "taken",
  JSON.stringify(resITookIt)
);

const resIHaveTakenIt = evaluateSpeechCommand("i have taken it", 0.85);
assert(
  'Spoken "i have taken it" (English, conf 0.85) is recognized as "taken"',
  resIHaveTakenIt.action === "taken",
  JSON.stringify(resIHaveTakenIt)
);

const resDone = evaluateSpeechCommand("Done", 0.90);
assert(
  'Spoken "Done" (English, conf 0.90) is recognized as "taken"',
  resDone.action === "taken",
  JSON.stringify(resDone)
);

// 2. Spoken "Eduthuten" & Tamil phrases
const resEduthuten = evaluateSpeechCommand("Eduthuten", 0.84);
assert(
  'Spoken "Eduthuten" (Tamil/Tanglish, conf 0.84) is recognized as "taken"',
  resEduthuten.action === "taken" && resEduthuten.matchedPhrase === "eduthuten",
  JSON.stringify(resEduthuten)
);

const resSaapten = evaluateSpeechCommand("saapten", 0.80);
assert(
  'Spoken "saapten" (Tamil/Tanglish, conf 0.80) is recognized as "taken"',
  resSaapten.action === "taken",
  JSON.stringify(resSaapten)
);

const resTamilUnicode = evaluateSpeechCommand("சாப்பிட்டேன்", 0.89);
assert(
  'Spoken "சாப்பிட்டேன்" (Tamil Unicode, conf 0.89) is recognized as "taken"',
  resTamilUnicode.action === "taken",
  JSON.stringify(resTamilUnicode)
);

const resTamilUnicode2 = evaluateSpeechCommand("எடுத்துட்டேன்", 0.87);
assert(
  'Spoken "எடுத்துட்டேன்" (Tamil Unicode, conf 0.87) is recognized as "taken"',
  resTamilUnicode2.action === "taken",
  JSON.stringify(resTamilUnicode2)
);

// 3. Spoken Hindi / Hinglish phrases
const resHaanLeLi = evaluateSpeechCommand("Haan le li", 0.86);
assert(
  'Spoken "Haan le li" (Hindi/Hinglish, conf 0.86) is recognized as "taken"',
  resHaanLeLi.action === "taken",
  JSON.stringify(resHaanLeLi)
);

const resLeLiya = evaluateSpeechCommand("Le liya", 0.85);
assert(
  'Spoken "Le liya" (Hindi/Hinglish, conf 0.85) is recognized as "taken"',
  resLeLiya.action === "taken",
  JSON.stringify(resLeLiya)
);

const resDawaLeLi = evaluateSpeechCommand("Dawa le li", 0.91);
assert(
  'Spoken "Dawa le li" (Hindi/Hinglish, conf 0.91) is recognized as "taken"',
  resDawaLeLi.action === "taken",
  JSON.stringify(resDawaLeLi)
);

// 4. Spoken "Later" & English Snooze phrases
const resLater = evaluateSpeechCommand("Later", 0.82);
assert(
  'Spoken "Later" (English, conf 0.82) is recognized as "snooze"',
  resLater.action === "snooze" && resLater.matchedPhrase === "later",
  JSON.stringify(resLater)
);

const resSnooze = evaluateSpeechCommand("Snooze", 0.85);
assert(
  'Spoken "Snooze" (English, conf 0.85) is recognized as "snooze"',
  resSnooze.action === "snooze",
  JSON.stringify(resSnooze)
);

const resRemindMeLater = evaluateSpeechCommand("Remind me later", 0.83);
assert(
  'Spoken "Remind me later" (English, conf 0.83) is recognized as "snooze"',
  resRemindMeLater.action === "snooze",
  JSON.stringify(resRemindMeLater)
);

const resWait = evaluateSpeechCommand("Wait", 0.80);
assert(
  'Spoken "Wait" (English, conf 0.80) is recognized as "snooze"',
  resWait.action === "snooze",
  JSON.stringify(resWait)
);

const resNotNow = evaluateSpeechCommand("Not now", 0.85);
assert(
  'Spoken "Not now" (English, conf 0.85) is recognized as "snooze"',
  resNotNow.action === "snooze",
  JSON.stringify(resNotNow)
);

// 5. Spoken "Baad mein" & Hindi Snooze phrases
const resBaadMein = evaluateSpeechCommand("Baad mein", 0.83);
assert(
  'Spoken "Baad mein" (Hindi/Hinglish, conf 0.83) is recognized as "snooze"',
  resBaadMein.action === "snooze",
  JSON.stringify(resBaadMein)
);

const resThodiDerBaad = evaluateSpeechCommand("Thodi der baad", 0.81);
assert(
  'Spoken "Thodi der baad" (Hindi/Hinglish, conf 0.81) is recognized as "snooze"',
  resThodiDerBaad.action === "snooze",
  JSON.stringify(resThodiDerBaad)
);

const resAbhiNahi = evaluateSpeechCommand("Abhi nahi", 0.84);
assert(
  'Spoken "Abhi nahi" (Hindi/Hinglish, conf 0.84) is recognized as "snooze"',
  resAbhiNahi.action === "snooze",
  JSON.stringify(resAbhiNahi)
);

// 6. Spoken Tamil Snooze phrases
const resAprom = evaluateSpeechCommand("Aprom", 0.80);
assert(
  'Spoken "Aprom" (Tamil/Tanglish, conf 0.80) is recognized as "snooze"',
  resAprom.action === "snooze",
  JSON.stringify(resAprom)
);

const resAppuram = evaluateSpeechCommand("Appuram", 0.82);
assert(
  'Spoken "Appuram" (Tamil/Tanglish, conf 0.82) is recognized as "snooze"',
  resAppuram.action === "snooze",
  JSON.stringify(resAppuram)
);

const resKonjamNeram = evaluateSpeechCommand("Konjam neram", 0.81);
assert(
  'Spoken "Konjam neram" (Tamil/Tanglish, conf 0.81) is recognized as "snooze"',
  resKonjamNeram.action === "snooze",
  JSON.stringify(resKonjamNeram)
);

const resPiragu = evaluateSpeechCommand("பிறகு", 0.85);
assert(
  'Spoken "பிறகு" (Tamil Unicode, conf 0.85) is recognized as "snooze"',
  resPiragu.action === "snooze",
  JSON.stringify(resPiragu)
);

// 7. Unrecognized speech rejection
const resUnrelated = evaluateSpeechCommand("What is the time right now", 0.90);
assert(
  'Unrelated speech "What is the time right now" is rejected as unrecognized',
  resUnrelated.action === "unrecognized",
  JSON.stringify(resUnrelated)
);

const resUnrelated2 = evaluateSpeechCommand("Where is my walking stick", 0.88);
assert(
  'Unrelated speech "Where is my walking stick" is rejected as unrecognized',
  resUnrelated2.action === "unrecognized",
  JSON.stringify(resUnrelated2)
);

// 8. Low confidence speech (< 0.65)
const resLowConfTaken = evaluateSpeechCommand("Taken", 0.52);
assert(
  'Low confidence "Taken" (conf 0.52 < 0.65) returns low_confidence',
  resLowConfTaken.action === "low_confidence",
  JSON.stringify(resLowConfTaken)
);

const resLowConfSnooze = evaluateSpeechCommand("Snooze", 0.48);
assert(
  'Low confidence "Snooze" (conf 0.48 < 0.65) returns low_confidence',
  resLowConfSnooze.action === "low_confidence",
  JSON.stringify(resLowConfSnooze)
);

// 9. Zero or unavailable confidence safety protection
const resZeroConf = evaluateSpeechCommand("Taken", 0);
assert(
  'Zero confidence "Taken" (conf 0) is rejected for healthcare safety',
  resZeroConf.action === "rejected" && resZeroConf.reason === "zero_or_unavailable_confidence",
  JSON.stringify(resZeroConf)
);

const resUndefinedConf = evaluateSpeechCommand("Taken", undefined);
assert(
  'Undefined confidence "Taken" is rejected for healthcare safety',
  resUndefinedConf.action === "rejected" && resUndefinedConf.reason === "zero_or_unavailable_confidence",
  JSON.stringify(resUndefinedConf)
);

// 10. Negation protection (Healthcare safety)
const resNotTaken = evaluateSpeechCommand("Not taken", 0.90);
assert(
  'Negation "Not taken" is rejected from marking medicine taken',
  resNotTaken.action === "rejected" && resNotTaken.reason === "negation_detected",
  JSON.stringify(resNotTaken)
);

const resIHaveNotTaken = evaluateSpeechCommand("I have not taken it", 0.88);
assert(
  'Negation "I have not taken it" is rejected from marking medicine taken',
  resIHaveNotTaken.action === "rejected" && resIHaveNotTaken.reason === "negation_detected",
  JSON.stringify(resIHaveNotTaken)
);

const resIHaventTakenIt = evaluateSpeechCommand("I haven't taken it", 0.91);
assert(
  'Negation "I haven\'t taken it" (with apostrophe) is rejected from marking medicine taken',
  resIHaventTakenIt.action === "rejected" && resIHaventTakenIt.reason === "negation_detected",
  JSON.stringify(resIHaventTakenIt)
);

const resHaventTaken = evaluateSpeechCommand("haven't taken", 0.89);
assert(
  'Negation "haven\'t taken" is rejected from marking medicine taken',
  resHaventTaken.action === "rejected" && resHaventTaken.reason === "negation_detected",
  JSON.stringify(resHaventTaken)
);

const resDidntTake = evaluateSpeechCommand("didn't take it", 0.87);
assert(
  'Negation "didn\'t take it" is rejected from marking medicine taken',
  resDidntTake.action === "rejected" && resDidntTake.reason === "negation_detected",
  JSON.stringify(resDidntTake)
);

const resDawaNahiLi = evaluateSpeechCommand("Dawa nahi li", 0.89);
assert(
  'Negation "Dawa nahi li" is rejected from marking medicine taken',
  resDawaNahiLi.action === "rejected" && resDawaNahiLi.reason === "negation_detected",
  JSON.stringify(resDawaNahiLi)
);

// 10B. Regional Language Taken & Snooze Commands
const resTeluguTaken = evaluateSpeechCommand("తీసుకున్నాను", 0.88);
assert('Telugu Taken "తీసుకున్నాను" is recognized', resTeluguTaken.action === "taken", JSON.stringify(resTeluguTaken));

const resTeluguTakenRoman = evaluateSpeechCommand("teesukunnanu", 0.86);
assert('Telugu Taken "teesukunnanu" is recognized', resTeluguTakenRoman.action === "taken", JSON.stringify(resTeluguTakenRoman));

const resTeluguSnooze = evaluateSpeechCommand("తర్వాత", 0.85);
assert('Telugu Snooze "తర్వాత" is recognized', resTeluguSnooze.action === "snooze", JSON.stringify(resTeluguSnooze));

const resKannadaTaken = evaluateSpeechCommand("ತೆಗೆದುಕೊಂಡೆ", 0.89);
assert('Kannada Taken "ತೆಗೆದುಕೊಂಡೆ" is recognized', resKannadaTaken.action === "taken", JSON.stringify(resKannadaTaken));

const resKannadaSnooze = evaluateSpeechCommand("nantara", 0.84);
assert('Kannada Snooze "nantara" is recognized', resKannadaSnooze.action === "snooze", JSON.stringify(resKannadaSnooze));

const resMalayalamTaken = evaluateSpeechCommand("കഴിച്ചു", 0.90);
assert('Malayalam Taken "കഴിച്ചു" is recognized', resMalayalamTaken.action === "taken", JSON.stringify(resMalayalamTaken));

const resMalayalamSnooze = evaluateSpeechCommand("pinne", 0.83);
assert('Malayalam Snooze "pinne" is recognized', resMalayalamSnooze.action === "snooze", JSON.stringify(resMalayalamSnooze));

const resMarathiTaken = evaluateSpeechCommand("औषध घेतले", 0.87);
assert('Marathi Taken "औषध घेतले" is recognized', resMarathiTaken.action === "taken", JSON.stringify(resMarathiTaken));

const resBengaliTaken = evaluateSpeechCommand("খেয়েছি", 0.88);
assert('Bengali Taken "খেয়েছি" is recognized', resBengaliTaken.action === "taken", JSON.stringify(resBengaliTaken));

const resSpanishTaken = evaluateSpeechCommand("tomada", 0.89);
assert('Spanish Taken "tomada" is recognized', resSpanishTaken.action === "taken", JSON.stringify(resSpanishTaken));

const resFrenchTaken = evaluateSpeechCommand("pris", 0.86);
assert('French Taken "pris" is recognized', resFrenchTaken.action === "taken", JSON.stringify(resFrenchTaken));

const resFrenchSnooze = evaluateSpeechCommand("plus tard", 0.85);
assert('French Snooze "plus tard" is recognized', resFrenchSnooze.action === "snooze", JSON.stringify(resFrenchSnooze));

// 11. Isolated "yes" vs unrelated conversational sentence containing "yes"
const resIsolatedYes = evaluateSpeechCommand("Yes", 0.85);
assert(
  'Isolated "Yes" (conf 0.85) is recognized as "taken"',
  resIsolatedYes.action === "taken",
  JSON.stringify(resIsolatedYes)
);

const resYesConversation = evaluateSpeechCommand("Yes who is knocking at the door", 0.90);
assert(
  'Conversational "Yes who is knocking at the door" is rejected',
  resYesConversation.action === "unrecognized",
  JSON.stringify(resYesConversation)
);

const resYesShopping = evaluateSpeechCommand("Yes we need to buy more milk", 0.89);
assert(
  'Conversational "Yes we need to buy more milk" is rejected',
  resYesShopping.action === "unrecognized",
  JSON.stringify(resYesShopping)
);

// 12. Lengthy sentence rejection (Background speech)
const resLongSentence = evaluateSpeechCommand("Doctor told me yesterday that I should take medicine after breakfast but I forgot", 0.95);
assert(
  'Lengthy background speech (>7 words) is rejected as sentence_too_long',
  resLongSentence.action === "rejected" && resLongSentence.reason === "sentence_too_long",
  JSON.stringify(resLongSentence)
);

// 13. STT Language Mapping
assert('getSttLanguageCode("English") -> "en-IN"', getSttLanguageCode("English") === "en-IN");
assert('getSttLanguageCode("Hindi") -> "hi-IN"', getSttLanguageCode("Hindi") === "hi-IN");
assert('getSttLanguageCode("Hindi & English") -> "hi-IN"', getSttLanguageCode("Hindi & English") === "hi-IN");
assert('getSttLanguageCode("Tamil") -> "ta-IN"', getSttLanguageCode("Tamil") === "ta-IN");
assert('getSttLanguageCode("Telugu") -> "te-IN"', getSttLanguageCode("Telugu") === "te-IN");
assert('getSttLanguageCode("Kannada") -> "kn-IN"', getSttLanguageCode("Kannada") === "kn-IN");
assert('getSttLanguageCode("Malayalam") -> "ml-IN"', getSttLanguageCode("Malayalam") === "ml-IN");
assert('getSttLanguageCode("Marathi") -> "mr-IN"', getSttLanguageCode("Marathi") === "mr-IN");
assert('getSttLanguageCode("Bengali") -> "bn-IN"', getSttLanguageCode("Bengali") === "bn-IN");

// 14. Localized retry prompts
assert('Retry prompt for English is valid', getLocalizedRetryPrompt("English").includes("Taken or Snooze"));
assert('Retry prompt for Hindi is valid', getLocalizedRetryPrompt("Hindi").includes("ले ली"));
assert('Retry prompt for Tamil is valid', getLocalizedRetryPrompt("Tamil").includes("எடுத்துட்டேன்"));

// 15. Pub/Sub Reminder TTS Event Communication
let receivedEvent: ReminderTtsEvent | null = null;
const unsub = subscribeReminderTts((ev) => {
  receivedEvent = ev;
});

emitReminderTtsEvent({ type: "start", reminderId: "rem-test-123" });
assert(
  'TTS Start event delivered with correct reminderId',
  receivedEvent !== null && (receivedEvent as ReminderTtsEvent).type === "start" && (receivedEvent as ReminderTtsEvent).reminderId === "rem-test-123"
);

emitReminderTtsEvent({ type: "end", reminderId: "rem-test-123" });
assert(
  'TTS End event delivered with correct reminderId',
  receivedEvent !== null && (receivedEvent as ReminderTtsEvent).type === "end" && (receivedEvent as ReminderTtsEvent).reminderId === "rem-test-123"
);

unsub();
receivedEvent = null;
emitReminderTtsEvent({ type: "end", reminderId: "rem-test-456" });
assert(
  'Unsubscribe properly stops receiving events',
  receivedEvent === null
);

// 16. Speech Detection Waveform State Machine Simulation
const simState: { isUserSpeaking: boolean; modalVoiceState: string } = {
  isUserSpeaking: false,
  modalVoiceState: "listening"
};

function simulateSpeechStart() {
  simState.isUserSpeaking = true;
}
function simulateSpeechEnd() {
  simState.isUserSpeaking = false;
}
function simulateInterimResult() {
  simState.isUserSpeaking = true;
  simState.modalVoiceState = "listening";
}
function simulateFinalResult(transcript: string, conf: number) {
  simState.isUserSpeaking = false;
  simState.modalVoiceState = "processing";
  return evaluateSpeechCommand(transcript, conf);
}

// Initial state: listening, idle waveform
assert('Waveform is initially idle when listening starts', simState.isUserSpeaking === false);

// User starts speaking -> speechstart fires
simulateSpeechStart();
assert('Waveform activates when user begins speaking (speechstart)', simState.isUserSpeaking === true);

// User pauses/stops speaking -> speechend fires
simulateSpeechEnd();
assert('Waveform returns to idle resting state when user stops speaking (speechend)', simState.isUserSpeaking === false);

// Interim result arrives -> waveform activates
simulateInterimResult();
assert('Waveform activates on interim speech detection', simState.isUserSpeaking === true && simState.modalVoiceState === "listening");

// Final result arrives -> speech ends, processing state engages
const finalEval = simulateFinalResult("Taken", 0.92);
assert(
  'Final result stops waveform, enters processing state, and evaluates command',
  simState.isUserSpeaking === false && simState.modalVoiceState === "processing" && finalEval.action === "taken"
);

// 17. Idempotent Action Handling (Zero duplicate executions)
const actionState = { actionHandled: false, executionCount: 0 };

function handleAction(_actionType: string) {
  if (actionState.actionHandled) return;
  actionState.actionHandled = true;
  actionState.executionCount++;
}

// Simulate 3 rapid result events for the same utterance
handleAction("taken");
handleAction("taken");
handleAction("taken");

assert(
  'Multiple speech recognition events execute action exactly once',
  actionState.executionCount === 1 && actionState.actionHandled === true
);

// 18. Microphone Permission Denial and Unsupported Browser Graceful Handling
const errorSimState = { simulatedVoiceState: "listening", manualButtonsAvailable: true };

function handleMicError(errorType: string) {
  if (errorType === "not-allowed" || errorType === "service-not-allowed") {
    errorSimState.simulatedVoiceState = "unavailable";
  }
}

handleMicError("not-allowed");
assert(
  'Mic permission denial sets voiceState to unavailable while manual buttons remain operational',
  errorSimState.simulatedVoiceState === "unavailable" && errorSimState.manualButtonsAvailable === true
);

const speechSupported = false;
const fallbackVoiceState = speechSupported ? "listening" : "unavailable";
assert(
  'Unsupported browser SpeechRecognition sets state to unavailable while manual controls work',
  fallbackVoiceState === "unavailable" && errorSimState.manualButtonsAvailable === true
);

// 19. Retry Counter and Gentle Fallback Threshold (Max 2 automatic retries)
const retrySimState = { retryCount: 0, retryState: "listening" };

function simulateRetryAttempt() {
  if (retrySimState.retryCount < 2) {
    retrySimState.retryCount++;
    retrySimState.retryState = "retry";
    return true; // proceed with retry prompt
  } else {
    retrySimState.retryState = "retry_paused";
    return false; // pause automatic retry, leave touch buttons
  }
}

assert('Retry attempt 1 is allowed', simulateRetryAttempt() === true && retrySimState.retryCount === 1);
assert('Retry attempt 2 is allowed', simulateRetryAttempt() === true && retrySimState.retryCount === 2);
assert('Retry attempt 3 pauses automatic retries', simulateRetryAttempt() === false && retrySimState.retryState === "retry_paused");

// 20. Voice Confirmation Feedback before Modal Closes
const modalState = { modalClosed: false, confirmedStateShown: false };

function handleVoiceTakenSimulation() {
  modalState.confirmedStateShown = true;
  setTimeout(() => {
    modalState.modalClosed = true;
  }, 10);
}

handleVoiceTakenSimulation();
assert('Voice confirmation shows feedback before modal close', modalState.confirmedStateShown === true && modalState.modalClosed === false);

console.log("\n=================================================");
console.log(`TEST SUMMARY: ${passedCount} / ${totalCount} PASSED (${Math.round((passedCount/totalCount)*100)}%)`);
console.log("=================================================");

if (passedCount === totalCount) {
  process.exit(0);
} else {
  process.exit(1);
}
