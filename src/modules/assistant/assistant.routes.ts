import { Router } from "express";
import { optionalAuth } from "@/middlewares/auth";
import { createRateLimiter } from "@/middlewares/rateLimit";
import {
  chatWithAssistant,
  synthesizeAssistantSpeech,
  transcribeAssistantAudio,
} from "./controllers";

const assistantLimiter = createRateLimiter({
  windowMs: 5 * 60 * 1000,
  max: 120,
  keyPrefix: "assistant-chat",
});

export const assistantRouter = Router();

assistantRouter.post(
  "/assistant/chat",
  assistantLimiter,
  optionalAuth,
  chatWithAssistant,
);
assistantRouter.post(
  "/assistant/transcribe",
  assistantLimiter,
  optionalAuth,
  transcribeAssistantAudio,
);
assistantRouter.post(
  "/assistant/tts",
  assistantLimiter,
  optionalAuth,
  synthesizeAssistantSpeech,
);
