import type { NextFunction, Request, Response } from "express";
import { getAuthenticatedUser } from "@/lib/auth";
import { transcribeAudioWithGemini } from "../assistant.llm";
import {
  AssistantChatSchema,
  AssistantTranscribeSchema,
} from "../assistant.schema";
import { handleAssistantChat } from "../assistant.service";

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
