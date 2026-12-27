import type { NextFunction, Request, Response } from "express";
import { MsEdgeTTS, OUTPUT_FORMAT } from "msedge-tts";
import { z } from "zod";

const SpeakRequestSchema = z.object({
  text: z.string().trim().min(1).max(600),
  lang: z.string().trim().max(16).optional(),
});

const BENGALI_CHAR_RE = /[\u0980-\u09FF]/;

const escapeForSsml = (text: string) =>
  text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");

export const speakAssistantReply = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const parsed = SpeakRequestSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ message: "Invalid speech input" });
    }

    const { text, lang } = parsed.data;
    const isBangla =
      BENGALI_CHAR_RE.test(text) ||
      Boolean(lang && lang.toLowerCase().startsWith("bn"));

    const voiceName = isBangla ? "bn-BD-NabanitaNeural" : "en-US-AriaNeural";
    const tts = new MsEdgeTTS({
      connectionTimeoutMs: 8000,
      synthesisTimeoutMs: 12000,
    });

    try {
      await tts.setMetadata(
        voiceName,
        OUTPUT_FORMAT.AUDIO_24KHZ_48KBITRATE_MONO_MP3,
      );

      const { audioStream } = tts.toStream(escapeForSsml(text));
      const chunks: Buffer[] = [];

      await new Promise<void>((resolve, reject) => {
        audioStream.on("data", (chunk: Buffer | Uint8Array) => {
          chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
        });
        audioStream.on("end", () => resolve());
        audioStream.on("error", (err) => reject(err));
      });

      const audioBuffer = Buffer.concat(chunks);
      if (audioBuffer.length === 0) {
        return res.status(502).json({ message: "Failed to synthesize voice" });
      }

      res.setHeader("Content-Type", "audio/mpeg");
      res.setHeader("Cache-Control", "no-store");
      return res.status(200).send(audioBuffer);
    } finally {
      tts.close();
    }
  } catch (error) {
    next(error);
  }
};
