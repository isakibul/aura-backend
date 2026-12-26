import type { NextFunction, Request, Response } from "express";
import { getAuthenticatedUser } from "@/lib/auth";
import { transcribeAudioWithGemini } from "../assistant.llm";
import {
  AssistantChatSchema,
  AssistantTranscribeSchema,
  AssistantTtsSchema,
} from "../assistant.schema";
import { handleAssistantChat } from "../assistant.service";

const splitTtsChunks = (text: string, maxLen = 175): string[] => {
  const cleaned = text.replace(/\s+/g, " ").trim();
  if (!cleaned) return [];
  if (cleaned.length <= maxLen) return [cleaned];

  const chunks: string[] = [];
  const sentences = cleaned.split(/(?<=[.!?।])\s+/);
  let current = "";

  for (const sentence of sentences) {
    if (sentence.length > maxLen) {
      if (current) {
        chunks.push(current.trim());
        current = "";
      }
      const words = sentence.split(" ");
      let part = "";
      for (const word of words) {
        if ((part + " " + word).trim().length > maxLen) {
          if (part) chunks.push(part.trim());
          part = word;
        } else {
          part = part ? `${part} ${word}` : word;
        }
      }
      if (part) chunks.push(part.trim());
    } else if ((current + " " + sentence).trim().length > maxLen) {
      if (current) chunks.push(current.trim());
      current = sentence;
    } else {
      current = current ? `${current} ${sentence}` : sentence;
    }
  }
  if (current) chunks.push(current.trim());
  return chunks.slice(0, 5);
};

export const synthesizeAssistantSpeech = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const parsed = AssistantTtsSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ errors: parsed.error.message });
    }

    const { text, language } = parsed.data;
    const hasBengali = /[\u0980-\u09FF]/.test(text);
    const tl = hasBengali || language === "bn-BD" ? "bn" : "en";
    const chunks = splitTtsChunks(text);

    const buffers: Buffer[] = [];
    for (const chunk of chunks) {
      const url = `https://translate.google.com/translate_tts?ie=UTF-8&client=tw-ob&tl=${tl}&q=${encodeURIComponent(chunk)}`;
      const ttsRes = await fetch(url, {
        headers: {
          "User-Agent":
            "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/125.0.0.0 Safari/537.36",
        },
      });
      if (!ttsRes.ok) {
        return res
          .status(502)
          .json({ message: `TTS service returned HTTP ${ttsRes.status}` });
      }
      const arr = await ttsRes.arrayBuffer();
      buffers.push(Buffer.from(arr));
    }

    const audio = Buffer.concat(buffers);
    res.setHeader("Content-Type", "audio/mpeg");
    res.setHeader("Cache-Control", "no-store");
    return res.status(200).send(audio);
  } catch (error) {
    next(error);
  }
};

export const chatWithAssistant = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const parsed = AssistantChatSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ errors: parsed.error.message });
    }

    const user = getAuthenticatedUser(req);
    const result = await handleAssistantChat(parsed.data, user);

    if (result.cartSessionId) {
      res.setHeader("x-cart-session-id", result.cartSessionId);
    }

    return res.status(200).json(result);
  } catch (error) {
    next(error);
  }
};

export const transcribeAssistantAudio = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const parsed = AssistantTranscribeSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ errors: parsed.error.message });
    }

    const transcript = await transcribeAudioWithGemini(parsed.data);
    return res.status(200).json({ transcript });
  } catch (error) {
    const msg = error instanceof Error ? error.message : "Transcription failed";
    if (msg.includes("GEMINI_API_KEY") || msg.includes("Audio transcription failed")) {
      return res.status(400).json({ message: msg });
    }
    next(error);
  }
};
