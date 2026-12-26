import { GEMINI_API_KEY, GEMINI_MODEL } from "@/config";
import type { AssistantChatInput } from "./assistant.schema";
import {
  addToCartTool,
  confirmAndPlaceOrderTool,
  getCartTool,
  navigatePageTool,
  openProductTool,
  prepareCheckoutTool,
  removeFromCartTool,
  searchProductsTool,
  type ToolExecutionContext,
  validateCouponTool,
} from "./assistant.tools";

export class GeminiFallbackError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "GeminiFallbackError";
  }
}

type GeminiPart =
  | { text: string }
  | { functionCall: { name: string; args?: Record<string, unknown> } }
  | { functionResponse: { name: string; response: Record<string, unknown> } };

type GeminiContent = {
  role: "user" | "model";
  parts: GeminiPart[];
};

const TOOL_DECLARATIONS = [
  {
    name: "search_products",
    description:
      "Search and filter published Velocity store products by keyword, category, price range, deals, or in-stock status. Always call this when the user asks to browse, find, or see products.",
    parameters: {
      type: "OBJECT",
      properties: {
        query: { type: "STRING", description: "Search keywords (e.g. keyboard, lamp, audio, mouse, dock)" },
        category: { type: "STRING", description: "Optional category name or slug" },
        minPrice: { type: "NUMBER", description: "Minimum price in USD" },
        maxPrice: { type: "NUMBER", description: "Maximum price in USD" },
        dealsOnly: { type: "BOOLEAN", description: "Set true to show only discounted/sale items" },
        inStock: { type: "BOOLEAN", description: "Set true to show only in-stock items" },
      },
    },
  },
  {
    name: "open_product",
    description:
      "Navigate the storefront directly to a specific product's detail page when the user wants to view, open, or inspect a product.",
    parameters: {
      type: "OBJECT",
      properties: {
        productId: { type: "STRING", description: "Exact product ID if known" },
        productName: { type: "STRING", description: "Product name to open" },
      },
    },
  },
  {
    name: "navigate_page",
    description:
      "Navigate the storefront to a specific page or open the shopping bag drawer. Use when the user asks to go to home, deals, bag, cart, checkout, orders, wishlist, or profile.",
    parameters: {
      type: "OBJECT",
      properties: {
        page: {
          type: "STRING",
          description: "One of: home, deals, bag, cart, checkout, orders, wishlist, profile",
        },
      },
      required: ["page"],
    },
  },
  {
    name: "get_cart",
    description: "Inspect the user's current shopping bag items and subtotal.",
    parameters: { type: "OBJECT", properties: {} },
  },
  {
    name: "add_to_cart",
    description: "Add a product to the user's shopping bag by productId or productName with quantity.",
    parameters: {
      type: "OBJECT",
      properties: {
        productId: { type: "STRING", description: "Exact product ID if known" },
        productName: { type: "STRING", description: "Product name or keywords to match" },
        quantity: { type: "INTEGER", description: "Quantity to add (default 1)" },
      },
    },
  },
  {
    name: "remove_from_cart",
    description: "Remove a product from the user's shopping bag.",
    parameters: {
      type: "OBJECT",
      properties: {
        productId: { type: "STRING", description: "Exact product ID if known" },
        productName: { type: "STRING", description: "Product name to remove" },
      },
    },
  },
  {
    name: "validate_coupon",
    description: "Validate a promo/coupon code against the current cart subtotal.",
    parameters: {
      type: "OBJECT",
      properties: {
        code: { type: "STRING", description: "Promo code (e.g. WELCOME10, SAVE15)" },
      },
      required: ["code"],
    },
  },
  {
    name: "prepare_checkout",
    description:
      "Prepare an order checkout preview using the user's bag, saved shipping address, and optional coupon code. NEVER place an order without calling prepare_checkout first and getting explicit user confirmation.",
    parameters: {
      type: "OBJECT",
      properties: {
        couponCode: { type: "STRING", description: "Optional promo code to apply" },
        addressLabel: { type: "STRING", description: "Optional saved address label (e.g. Home, Office)" },
      },
    },
  },
  {
    name: "confirm_and_place_order",
    description:
      "Place the final order ONLY when a pendingCheckout summary already exists and the user explicitly confirms (e.g. says 'yes', 'confirm', 'place order', 'hae').",
    parameters: { type: "OBJECT", properties: {} },
  },
];

const executeTool = async (
  name: string,
  args: Record<string, unknown> | undefined,
  ctx: ToolExecutionContext,
): Promise<Record<string, unknown>> => {
  const safeArgs = args ?? {};
  switch (name) {
    case "search_products":
      return await searchProductsTool(ctx, {
        query: typeof safeArgs.query === "string" ? safeArgs.query : undefined,
        category: typeof safeArgs.category === "string" ? safeArgs.category : undefined,
        minPrice: typeof safeArgs.minPrice === "number" ? safeArgs.minPrice : undefined,
        maxPrice: typeof safeArgs.maxPrice === "number" ? safeArgs.maxPrice : undefined,
        dealsOnly: typeof safeArgs.dealsOnly === "boolean" ? safeArgs.dealsOnly : undefined,
        inStock: typeof safeArgs.inStock === "boolean" ? safeArgs.inStock : undefined,
      });
    case "open_product":
      return await openProductTool(ctx, {
        productId: typeof safeArgs.productId === "string" ? safeArgs.productId : undefined,
        productName: typeof safeArgs.productName === "string" ? safeArgs.productName : undefined,
      });
    case "navigate_page":
      return navigatePageTool(ctx, {
        page: typeof safeArgs.page === "string" ? safeArgs.page : "home",
      });
    case "get_cart":
      return await getCartTool(ctx);
    case "add_to_cart":
      return await addToCartTool(ctx, {
        productId: typeof safeArgs.productId === "string" ? safeArgs.productId : undefined,
        productName: typeof safeArgs.productName === "string" ? safeArgs.productName : undefined,
        quantity: typeof safeArgs.quantity === "number" ? safeArgs.quantity : 1,
      });
    case "remove_from_cart":
      return await removeFromCartTool(ctx, {
        productId: typeof safeArgs.productId === "string" ? safeArgs.productId : undefined,
        productName: typeof safeArgs.productName === "string" ? safeArgs.productName : undefined,
      });
    case "validate_coupon":
      return await validateCouponTool(ctx, {
        code: typeof safeArgs.code === "string" ? safeArgs.code : "",
      });
    case "prepare_checkout":
      return await prepareCheckoutTool(ctx, {
        couponCode: typeof safeArgs.couponCode === "string" ? safeArgs.couponCode : undefined,
        addressLabel: typeof safeArgs.addressLabel === "string" ? safeArgs.addressLabel : undefined,
      });
    case "confirm_and_place_order":
      return await confirmAndPlaceOrderTool(ctx);
    default:
      return { error: `Unknown tool: ${name}` };
  }
};

export const runGeminiAssistant = async (
  input: AssistantChatInput,
  ctx: ToolExecutionContext,
): Promise<string> => {
  if (!GEMINI_API_KEY) {
    throw new GeminiFallbackError("GEMINI_API_KEY not configured");
  }

  const pendingNote = ctx.pendingCheckout
    ? `\nA checkout preview is currently awaiting confirmation: $${ctx.pendingCheckout.grandTotal.toFixed(2)} (${ctx.pendingCheckout.items.length} item(s)) to ${ctx.pendingCheckout.shippingAddress}. If the user explicitly confirms, call confirm_and_place_order.`
    : "";

  const systemPrompt = [
    "You are Velocity AI, a friendly, concise voice shopping assistant for Velocity (a curated workspace hardware & desk essentials store).",
    "Keep replies brief (1-3 short sentences), natural for spoken audio, and never use markdown tables or long bullet lists.",
    "Always use tools to look up real products, prices, cart items, coupons, and checkout — NEVER invent products or prices.",
    "Support English, Bengali, and Banglish naturally; reply in the same language style the user uses.",
    "Free express shipping applies on orders over $100 (otherwise $10). Payment method is Cash on Delivery (COD).",
    "SAFETY RULE: Before placing any order, you MUST call prepare_checkout first and ask the user to confirm. Only call confirm_and_place_order after explicit confirmation.",
    ctx.user
      ? `The user is signed in as ${ctx.user.name}.`
      : "The user is browsing as a guest (can search & add to bag, must sign in to checkout).",
    ctx.currentPath
      ? `The user is currently viewing route: ${ctx.currentPath}. If they say "this" or "it" on a /products/<slug> page, it refers to that product.`
      : "",
    "Your tools automatically navigate the live storefront page for the user (filtering the catalog, opening product pages, opening the bag, etc.). Keep replies super brief (1-2 sentences) since the user sees the live page update right in front of them.",
    pendingNote,
  ]
    .filter(Boolean)
    .join(" ");

  const contents: GeminiContent[] = [
    ...input.history.slice(-10).map((m) => ({
      role: (m.role === "assistant" ? "model" : "user") as "user" | "model",
      parts: [{ text: m.content }],
    })),
    { role: "user", parts: [{ text: input.message }] },
  ];

  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(GEMINI_MODEL)}:generateContent?key=${encodeURIComponent(GEMINI_API_KEY)}`;

  for (let round = 0; round < 4; round += 1) {
    let response: Response;
    try {
      response = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: systemPrompt }] },
          contents,
          tools: [{ functionDeclarations: TOOL_DECLARATIONS }],
          generationConfig: {
            temperature: 0.4,
            maxOutputTokens: 320,
          },
        }),
      });
    } catch (err) {
      throw new GeminiFallbackError(
        err instanceof Error ? err.message : "Network error calling Gemini",
      );
    }

    if (!response.ok) {
      const errText = await response.text().catch(() => "");
      console.error(`[assistant] Gemini chat HTTP ${response.status}:`, errText.slice(0, 300));
      throw new GeminiFallbackError(`Gemini HTTP ${response.status}`);
    }

    const data = (await response.json()) as {
      candidates?: Array<{
        content?: { role?: string; parts?: GeminiPart[] };
      }>;
    };

    const parts = data.candidates?.[0]?.content?.parts ?? [];
    const functionCalls = parts.filter(
      (p): p is { functionCall: { name: string; args?: Record<string, unknown> } } =>
        "functionCall" in p,
    );

    if (functionCalls.length === 0) {
      const text = parts
        .filter((p): p is { text: string } => "text" in p)
        .map((p) => p.text)
        .join(" ")
        .trim();
      if (!text) {
        throw new GeminiFallbackError("Empty Gemini response");
      }
      return text;
    }

    contents.push({ role: "model", parts });

    const responseParts: GeminiPart[] = [];
    for (const fc of functionCalls) {
      const result = await executeTool(
        fc.functionCall.name,
        fc.functionCall.args,
        ctx,
      );
      responseParts.push({
        functionResponse: {
          name: fc.functionCall.name,
          response: result,
        },
      });
    }

    contents.push({ role: "user", parts: responseParts });
  }

  throw new GeminiFallbackError("Tool loop limit reached");
};

export const transcribeAudioWithGemini = async ({
  audioBase64,
  mimeType,
  language,
}: {
  audioBase64: string;
  mimeType: string;
  language: string;
}): Promise<string> => {
  if (!GEMINI_API_KEY) {
    throw new Error(
      "Voice recording requires GEMINI_API_KEY in aura-backend/.env (free from Google AI Studio).",
    );
  }

  const cleanBase64 = audioBase64.includes(",")
    ? audioBase64.split(",")[1]
    : audioBase64;
  const cleanMime = mimeType.split(";")[0].trim() || "audio/webm";

  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(GEMINI_MODEL)}:generateContent?key=${encodeURIComponent(GEMINI_API_KEY)}`;

  const response = await fetch(endpoint, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      contents: [
        {
          role: "user",
          parts: [
            {
              text: `Listen carefully to this audio clip. If there is NO clear, intentional human speech (only silence, static, fan hum, clicks, breathing, or faint background noise), you MUST return ONLY the exact string: [SILENCE]. Never invent, guess, or hallucinate words. If there IS clear human speech (English, Bengali, or Banglish; hint: ${language}), return ONLY the exact spoken words with no quotes or commentary.`,
            },
            {
              inlineData: {
                mimeType: cleanMime,
                data: cleanBase64,
              },
            },
          ],
        },
      ],
      generationConfig: {
        temperature: 0,
        maxOutputTokens: 200,
      },
    }),
  });

  if (!response.ok) {
    const errText = await response.text().catch(() => "");
    console.error(`[assistant] Gemini transcribe HTTP ${response.status}:`, errText.slice(0, 300));
    let detail = `Gemini HTTP ${response.status}`;
    try {
      const parsedErr = JSON.parse(errText) as { error?: { message?: string } };
      if (parsedErr.error?.message) detail = parsedErr.error.message;
    } catch {
      // ignore
    }
    throw new Error(`Audio transcription failed: ${detail}`);
  }

  const data = (await response.json()) as {
    candidates?: Array<{
      content?: { parts?: Array<{ text?: string }> };
    }>;
  };

  const raw =
    data.candidates?.[0]?.content?.parts
      ?.map((p) => p.text || "")
      .join(" ")
      .trim() || "";

  if (
    !raw ||
    /^\[.*\]$/.test(raw) ||
    /\[silence\]/i.test(raw) ||
    raw.length < 2
  ) {
    return "";
  }
  return raw;
};
