import type { NextFunction, Request, Response } from "express";

const DEEPGRAM_LISTEN_URL = "https://api.deepgram.com/v1/listen";
const GROQ_TRANSCRIBE_URL =
  "https://api.groq.com/openai/v1/audio/transcriptions";
const GROQ_WHISPER_MODEL = "whisper-large-v3";

const EN_PROMPT =
  "NextGear online store shopping assistant Nexa. Mechanical keyboard, wireless mouse, headphones, Thunderbolt dock, desk lamp, desk mat, laptop stand, 4K webcam, condenser microphone, wireless charging pad, NVMe SSD, monitor light bar, deals, sale, cart, bag, checkout, orders, wishlist.";

const BN_PROMPT =
  "NextGear অনলাইন শপ অ্যাসিস্ট্যান্ট Nexa। কিবোর্ড, মাউস, হেডফোন, ডেস্ক ল্যাম্প, ওয়েবক্যাম, মাইক্রোফোন, ডিল, অফার, কার্ট, অর্ডার, চেকআউট।";

const DEEPGRAM_KEYTERMS = [
  "NextGear",
  "Nexa",
  "keyboard",
  "headphones",
  "Thunderbolt",
  "webcam",
  "microphone",
  "checkout",
  "wishlist",
];

const SILENCE_HALLUCINATION_RE =
  /^(thank you\.?|thanks for watching\.?|thanks\.?|you\.?|bye\.?|goodbye\.?|okay\.?|ok\.?|hmm+\.?|uh+\.?|um+\.?|subtitles by.*|amara\.org.*|\.+|,+|!+|\?+)$/i;

const REPETITION_HALLUCINATION_RE =
  /(\b[\p{L}\p{N}']+(?:\s+[\p{L}\p{N}']+){0,3}\b)(?:[\s,.!?]+\1){2,}/iu;

type DeepgramResponse = {
  results?: {
    channels?: Array<{
      alternatives?: Array<{
        transcript?: string;
        confidence?: number;
      }>;
    }>;
  };
};

type WhisperSegment = {
  text?: string;
  no_speech_prob?: number;
  avg_logprob?: number;
  compression_ratio?: number;
};

type WhisperVerboseResponse = {
  text?: string;
  segments?: WhisperSegment[];
};

const resolveExtension = (mimeType: string): string => {
  const lower = mimeType.toLowerCase();
  if (lower.includes("wav")) return "wav";
  if (lower.includes("ogg")) return "ogg";
  if (lower.includes("mp4") || lower.includes("m4a")) return "m4a";
  if (lower.includes("mpeg") || lower.includes("mp3")) return "mp3";
  return "webm";
};

const transcribeWithDeepgram = async (
  audioBuffer: Buffer,
  contentType: string,
  lang: string,
  apiKey: string,
): Promise<{ text: string; ok: boolean }> => {
  const params = new URLSearchParams({
    model: "nova-3",
    smart_format: "true",
    punctuate: "true",
    language: lang === "en" ? "en" : "multi",
  });
  for (const term of DEEPGRAM_KEYTERMS) {
    params.append("keyterm", term);
  }

  const dgRes = await fetch(`${DEEPGRAM_LISTEN_URL}?${params.toString()}`, {
    method: "POST",
    headers: {
      Authorization: `Token ${apiKey}`,
      "Content-Type": contentType,
    },
    body: new Uint8Array(audioBuffer),
    signal: AbortSignal.timeout(15_000),
  });

  if (!dgRes.ok) {
    const errText = await dgRes.text().catch(() => "");
    console.error(
      `[assistant] Deepgram transcribe failed (${dgRes.status}):`,
      errText.slice(0, 300),
    );
    return { text: "", ok: false };
  }

  const data = (await dgRes.json()) as DeepgramResponse;
  const alt = data.results?.channels?.[0]?.alternatives?.[0];
  const transcript = (alt?.transcript || "").trim();
  const confidence = typeof alt?.confidence === "number" ? alt.confidence : 1;

  if (!transcript || (confidence < 0.35 && transcript.length < 4)) {
    return { text: "", ok: true };
  }

  return { text: transcript, ok: true };
};

const transcribeWithGroq = async (
  audioBuffer: Buffer,
  cleanMime: string,
  lang: string,
  apiKey: string,
): Promise<{ text: string; ok: boolean }> => {
  const ext = resolveExtension(cleanMime);
  const formData = new FormData();
  const audioBlob = new Blob([new Uint8Array(audioBuffer)], {
    type: cleanMime,
  });
  formData.append("file", audioBlob, `recording.${ext}`);
  formData.append("model", GROQ_WHISPER_MODEL);
  formData.append("response_format", "verbose_json");
  formData.append("temperature", "0");
  if (lang) {
    formData.append("language", lang);
    formData.append("prompt", lang === "bn" ? BN_PROMPT : EN_PROMPT);
  } else {
    formData.append("prompt", EN_PROMPT);
  }

  const groqRes = await fetch(GROQ_TRANSCRIBE_URL, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
    },
    body: formData,
    signal: AbortSignal.timeout(20_000),
  });

  if (!groqRes.ok) {
    const errText = await groqRes.text().catch(() => "");
    console.error(
      `[assistant] Groq transcribe failed (${groqRes.status}):`,
      errText.slice(0, 300),
    );
    return { text: "", ok: false };
  }

  const data = (await groqRes.json()) as WhisperVerboseResponse;
  const segments = Array.isArray(data.segments) ? data.segments : [];

  let cleaned = "";
  if (segments.length > 0) {
    const validParts = segments
      .filter((seg) => {
        const noSpeech =
          typeof seg.no_speech_prob === "number" && seg.no_speech_prob > 0.72;
        const lowConf =
          typeof seg.avg_logprob === "number" && seg.avg_logprob < -1.05;
        const looping =
          typeof seg.compression_ratio === "number" &&
          seg.compression_ratio > 2.2;
        return !noSpeech && !lowConf && !looping;
      })
      .map((seg) => (seg.text || "").trim())
      .filter(Boolean);
    cleaned = validParts.join(" ").trim();
  } else {
    cleaned = (data.text || "").trim();
  }

  if (
    !cleaned ||
    SILENCE_HALLUCINATION_RE.test(cleaned) ||
    REPETITION_HALLUCINATION_RE.test(cleaned)
  ) {
    return { text: "", ok: true };
  }

  return { text: cleaned, ok: true };
};

export const transcribeAudio = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const deepgramKey = process.env.DEEPGRAM_API_KEY?.trim();
    const groqKey = process.env.GROQ_API_KEY?.trim();

    if (!deepgramKey && !groqKey) {
      return res.status(503).json({
        message: "Voice transcription is not configured on the server.",
      });
    }

    if (!Buffer.isBuffer(req.body) || req.body.length < 600) {
      return res.status(200).json({ text: "" });
    }

    const rawContentType =
      (typeof req.headers["content-type"] === "string"
        ? req.headers["content-type"]
        : "audio/wav") || "audio/wav";
    const cleanMime = rawContentType.split(";")[0].trim() || "audio/wav";

    const rawLang =
      typeof req.headers["x-audio-lang"] === "string"
        ? req.headers["x-audio-lang"].trim().toLowerCase()
        : "";
    const lang = rawLang.startsWith("bn")
      ? "bn"
      : rawLang.startsWith("en")
        ? "en"
        : "";

    // Deepgram Nova-3 is primary for English/auto (dedicated non-hallucinating ASR).
    // For Bangla ("bn"), Groq Whisper large-v3 has native Bengali support; fall back to Deepgram multi if no Groq key.
    const preferGroqForBangla = lang === "bn" && Boolean(groqKey);

    if (deepgramKey && !preferGroqForBangla) {
      const dg = await transcribeWithDeepgram(
        req.body,
        cleanMime,
        lang || "en",
        deepgramKey,
      );
      if (dg.ok) {
        return res.status(200).json({ text: dg.text, provider: "deepgram" });
      }
      if (!groqKey) {
        return res.status(502).json({
          message: "Voice transcription failed. Please try again.",
        });
      }
    }

    if (groqKey) {
      const groq = await transcribeWithGroq(req.body, cleanMime, lang, groqKey);
      if (groq.ok) {
        return res.status(200).json({ text: groq.text, provider: "groq" });
      }
    }

    return res.status(502).json({
      message: "Voice transcription failed. Please try again.",
    });
  } catch (error) {
    next(error);
  }
};
