import type { NextFunction, Request, Response } from "express";

const GROQ_TRANSCRIBE_URL =
  "https://api.groq.com/openai/v1/audio/transcriptions";
const GROQ_WHISPER_MODEL = "whisper-large-v3-turbo";

const SILENCE_HALLUCINATION_RE =
  /^(thank you\.?|thanks for watching\.?|thanks\.?|you\.?|bye\.?|subtitles by.*|amara\.org.*|\.+|,+|!+|\?+)$/i;

type WhisperSegment = {
  text?: string;
  no_speech_prob?: number;
  avg_logprob?: number;
};

type WhisperVerboseResponse = {
  text?: string;
  segments?: WhisperSegment[];
};

const resolveExtension = (mimeType: string): string => {
  const lower = mimeType.toLowerCase();
  if (lower.includes("ogg")) return "ogg";
  if (lower.includes("mp4") || lower.includes("m4a")) return "m4a";
  if (lower.includes("wav")) return "wav";
  if (lower.includes("mpeg") || lower.includes("mp3")) return "mp3";
  return "webm";
};

export const transcribeAudio = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const apiKey = process.env.GROQ_API_KEY?.trim();
    if (!apiKey) {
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
        : "audio/webm") || "audio/webm";
    const cleanMime = rawContentType.split(";")[0].trim() || "audio/webm";
    const ext = resolveExtension(cleanMime);

    const rawLang =
      typeof req.headers["x-audio-lang"] === "string"
        ? req.headers["x-audio-lang"].trim().toLowerCase()
        : "";
    const lang = rawLang.startsWith("bn")
      ? "bn"
      : rawLang.startsWith("en")
        ? "en"
        : "";

    const formData = new FormData();
    const audioBlob = new Blob([new Uint8Array(req.body)], { type: cleanMime });
    formData.append("file", audioBlob, `recording.${ext}`);
    formData.append("model", GROQ_WHISPER_MODEL);
    formData.append("response_format", "verbose_json");
    formData.append("temperature", "0");
    if (lang) {
      formData.append("language", lang);
    }

    const groqRes = await fetch(GROQ_TRANSCRIBE_URL, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
      },
      body: formData,
      signal: AbortSignal.timeout(15_000),
    });

    if (!groqRes.ok) {
      const errText = await groqRes.text().catch(() => "");
      console.error(
        `[assistant] Groq transcribe failed (${groqRes.status}):`,
        errText.slice(0, 300),
      );
      return res.status(502).json({
        message: "Voice transcription failed. Please try again.",
      });
    }

    const data = (await groqRes.json()) as WhisperVerboseResponse;
    const segments = Array.isArray(data.segments) ? data.segments : [];

    // Filter out pure silence / low-confidence hallucinations
    if (
      segments.length > 0 &&
      segments.every(
        (seg) =>
          (typeof seg.no_speech_prob === "number" &&
            seg.no_speech_prob > 0.78) ||
          (typeof seg.avg_logprob === "number" && seg.avg_logprob < -1.15),
      )
    ) {
      return res.status(200).json({ text: "" });
    }

    const cleaned = (data.text || "").trim();
    if (!cleaned || SILENCE_HALLUCINATION_RE.test(cleaned)) {
      return res.status(200).json({ text: "" });
    }

    return res.status(200).json({ text: cleaned });
  } catch (error) {
    next(error);
  }
};
