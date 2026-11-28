import { NextRequest, NextResponse } from "next/server";

export const dynamic = "force-dynamic";

// Helper to determine if an API key is genuinely configured
export function isApiKeyConfigured(apiKey: string | undefined): boolean {
  return Boolean(
    apiKey &&
    apiKey.trim() !== "" &&
    !apiKey.includes("your_") &&
    !apiKey.includes("placeholder") &&
    apiKey !== "undefined"
  );
}

// Supported languages for explicit ISO-639-1 passing
const SUPPORTED_ISO_LANGUAGES = new Set([
  "en", // English
  "hi", // Hindi
  "ta", // Tamil
  "te", // Telugu
  "kn", // Kannada
  "ml", // Malayalam
  "mr", // Marathi
  "bn", // Bengali
  "es", // Spanish
  "fr", // French
]);

// GET endpoint to check whether Groq Whisper STT is configured
export async function GET() {
  const apiKey = process.env.GROQ_API_KEY;
  const configured = isApiKeyConfigured(apiKey);
  return NextResponse.json({
    configured,
    provider: "groq",
    model: "whisper-large-v3",
  });
}

export async function POST(req: NextRequest) {
  try {
    const apiKey = process.env.GROQ_API_KEY;

    // 1. Validate API Key
    if (!isApiKeyConfigured(apiKey)) {
      return NextResponse.json(
        {
          error: "Groq API key not configured. Configure GROQ_API_KEY in .env.local to enable Groq Whisper speech-to-text.",
          code: "GROQ_API_KEY_MISSING",
        },
        { status: 503 }
      );
    }

    // 2. Parse multipart/form-data
    let formData: FormData;
    try {
      formData = await req.formData();
    } catch {
      return NextResponse.json(
        { error: "Invalid form data payload", code: "INVALID_FORM_DATA" },
        { status: 400 }
      );
    }

    const audioFile = formData.get("file") as Blob | File | null;
    const requestedLanguage = (formData.get("language") as string | null)?.trim()?.toLowerCase() || "";

    // 3. Validate audio file presence
    if (!audioFile) {
      return NextResponse.json(
        { error: "No audio file provided in request", code: "NO_AUDIO_FILE" },
        { status: 400 }
      );
    }

    // 4. Validate audio file size
    const MAX_FILE_SIZE = 25 * 1024 * 1024; // 25 MB (Groq Whisper limit)
    if (audioFile.size > MAX_FILE_SIZE) {
      return NextResponse.json(
        { error: "Audio file exceeds maximum size limit of 25MB", code: "AUDIO_TOO_LARGE" },
        { status: 413 }
      );
    }

    if (audioFile.size < 100) {
      return NextResponse.json(
        { error: "Audio file is empty or too small", code: "EMPTY_AUDIO" },
        { status: 400 }
      );
    }

    // 5. Select proper file extension for Whisper API
    const mimeType = audioFile.type || "audio/webm";
    let fileName = "command.webm";
    if (mimeType.includes("mp4") || mimeType.includes("m4a")) fileName = "command.mp4";
    else if (mimeType.includes("wav")) fileName = "command.wav";
    else if (mimeType.includes("ogg")) fileName = "command.ogg";
    else if (mimeType.includes("mp3") || mimeType.includes("mpeg")) fileName = "command.mp3";

    // 6. Build payload for Groq Whisper
    const groqPayload = new FormData();
    groqPayload.append("file", audioFile, fileName);
    groqPayload.append("model", "whisper-large-v3");
    groqPayload.append("response_format", "json");

    // Clinical medication confirmation context prompt for higher accuracy
    groqPayload.append(
      "prompt",
      "Medication reminder voice commands: Taken, I took it, I have taken it, I have taken my medicine, Snooze, Remind me later, Later, Not now, Wait. Regional: Haan le li, Le liya, Dawa le li, Eduthuten, Saapten, சாப்பிட்டேன், எடுத்துட்டேன், Teesukunnanu, తీసుకున్నాను, Tegedukonde, ತೆಗೆದುಕೊಂಡೆ, Kazhichu, കഴിച്ചു, Ghetle, औषध घेतले, Kheyechi, খেয়েছি, Baad mein, Aprom, Tarvata."
    );

    // Pass ISO-639-1 language code only when known and supported;
    // omit for mixed/unknown so Whisper auto-detects code-switching
    if (requestedLanguage && SUPPORTED_ISO_LANGUAGES.has(requestedLanguage)) {
      groqPayload.append("language", requestedLanguage);
    }

    // 7. Send audio to Groq Whisper endpoint
    const groqResponse = await fetch("https://api.groq.com/openai/v1/audio/transcriptions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
      },
      body: groqPayload,
    });

    // 8. Handle Groq API specific error statuses
    if (groqResponse.status === 401) {
      return NextResponse.json(
        { error: "Invalid or unauthorized Groq API key", code: "GROQ_API_KEY_INVALID" },
        { status: 401 }
      );
    }

    if (groqResponse.status === 429) {
      return NextResponse.json(
        { error: "Groq Whisper API rate limit reached. Please try again shortly.", code: "GROQ_RATE_LIMIT" },
        { status: 429 }
      );
    }

    if (groqResponse.status === 413) {
      return NextResponse.json(
        { error: "Audio file too large for Groq Whisper", code: "GROQ_PAYLOAD_TOO_LARGE" },
        { status: 413 }
      );
    }

    if (!groqResponse.ok) {
      const errorText = await groqResponse.text();
      console.error("[Groq Whisper API Error]", groqResponse.status, errorText);
      return NextResponse.json(
        { error: "Groq Whisper transcription service error", code: "GROQ_API_ERROR" },
        { status: 502 }
      );
    }

    // 9. Parse successful transcription
    const groqResult = await groqResponse.json();
    const transcribedText = (groqResult?.text || "").trim();

    return NextResponse.json({
      text: transcribedText,
      language: requestedLanguage || "auto",
      isEmpty: transcribedText.length === 0,
    });
  } catch (err: any) {
    console.error("[Transcribe Voice Route Error]", err?.message || err);
    return NextResponse.json(
      { error: "Failed to transcribe voice audio", code: "INTERNAL_SERVER_ERROR" },
      { status: 500 }
    );
  }
}
