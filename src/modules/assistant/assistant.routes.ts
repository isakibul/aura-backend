import express, { Router } from "express";
import { optionalAuth } from "@/middlewares/auth";
import { createRateLimiter } from "@/middlewares/rateLimit";
import {
  chatWithAssistant,
  speakAssistantReply,
  transcribeAudio,
} from "./controllers";

const assistantLimiter = createRateLimiter({
  windowMs: 5 * 60 * 1000,
  max: 60,
  keyPrefix: "assistant-chat",
});

const transcribeLimiter = createRateLimiter({
  windowMs: 5 * 60 * 1000,
  max: 40,
  keyPrefix: "assistant-transcribe",
});

const speakLimiter = createRateLimiter({
  windowMs: 5 * 60 * 1000,
  max: 60,
  keyPrefix: "assistant-speak",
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
  transcribeLimiter,
  express.raw({
    type: ["audio/*", "application/octet-stream"],
    limit: "6mb",
  }),
  transcribeAudio,
);

assistantRouter.post("/assistant/speak", speakLimiter, speakAssistantReply);
