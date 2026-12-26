import { GEMINI_API_KEY } from "@/config";
import type { AuthenticatedUser } from "@/lib/auth";
import { runLocalAssistant } from "./assistant.fallback";
import { GeminiFallbackError, runGeminiAssistant } from "./assistant.llm";
import type { AssistantChatInput } from "./assistant.schema";
import {
  confirmAndPlaceOrderTool,
  type ToolExecutionContext,
} from "./assistant.tools";

const toSpeechText = (text: string) =>
  text
    .replace(/[*_`#]/g, "")
    .replace(/\s+/g, " ")
    .trim();

export const handleAssistantChat = async (
  input: AssistantChatInput,
  user: AuthenticatedUser | null,
) => {
  const ctx: ToolExecutionContext = {
    user,
    cartSessionId: input.cartSessionId || null,
    currentPath: input.currentPath || null,
    pendingCheckout: input.pendingCheckout ?? null,
    products: [],
    checkoutPreview: null,
    orderCreated: null,
    cartUpdated: false,
    navigateTo: null,
    uiAction: null,
    requiresAuth: false,
  };

  // Explicit 1-tap Confirm Order button in UI
  if (input.confirmOrder) {
    const res = await confirmAndPlaceOrderTool(ctx);
    const reply =
      res.ok && ctx.orderCreated
        ? `Order placed! Your order #${ctx.orderCreated.id.slice(0, 8).toUpperCase()} for $${ctx.orderCreated.grandTotal.toFixed(2)} is confirmed and a confirmation email has been sent.`
        : res.message || "Could not complete your order.";

    return {
      reply,
      speechText: toSpeechText(reply),
      products: ctx.products,
      cartSessionId: ctx.cartSessionId,
      cartUpdated: ctx.cartUpdated,
      checkoutPreview: ctx.checkoutPreview,
      orderCreated: ctx.orderCreated,
      navigateTo: ctx.navigateTo,
      uiAction: ctx.uiAction,
      requiresAuth: ctx.requiresAuth,
      mode: "local" as const,
    };
  }

  let reply: string;
  let mode: "ai" | "local" = "local";

  if (GEMINI_API_KEY) {
    try {
      reply = await runGeminiAssistant(input, ctx);
      mode = "ai";
    } catch (error) {
      if (!(error instanceof GeminiFallbackError)) {
        console.warn("[assistant] Gemini failed, falling back to local engine:", error);
      }
      reply = await runLocalAssistant(input, ctx);
      mode = "local";
    }
  } else {
    reply = await runLocalAssistant(input, ctx);
    mode = "local";
  }

  return {
    reply,
    speechText: toSpeechText(reply),
    products: ctx.products,
    cartSessionId: ctx.cartSessionId,
    cartUpdated: ctx.cartUpdated,
    checkoutPreview: ctx.checkoutPreview,
    orderCreated: ctx.orderCreated,
    navigateTo: ctx.navigateTo,
    uiAction: ctx.uiAction,
    requiresAuth: ctx.requiresAuth,
    mode,
  };
};
