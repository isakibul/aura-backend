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

const NUMBER_WORDS: Record<string, number> = {
  one: 1,
  a: 1,
  an: 1,
  ekta: 1,
  two: 2,
  duita: 2,
  three: 3,
  tinta: 3,
  four: 4,
  five: 5,
};

const extractQuantity = (text: string): number => {
  const digitMatch = text.match(/\b([1-9])\b/);
  if (digitMatch) return Number(digitMatch[1]);
  for (const [word, qty] of Object.entries(NUMBER_WORDS)) {
    if (new RegExp(`\\b${word}\\b`, "i").test(text)) {
      return qty;
    }
  }
  return 1;
};

const extractMaxPrice = (text: string): number | undefined => {
  const m = text.match(/(?:under|below|less than|max|within|niche)\s*\$?\s*(\d+)/i);
  return m ? Number(m[1]) : undefined;
};

const extractMinPrice = (text: string): number | undefined => {
  const m = text.match(/(?:over|above|more than|min|upore)\s*\$?\s*(\d+)/i);
  return m ? Number(m[1]) : undefined;
};

const extractCouponCode = (text: string): string | undefined => {
  const m = text.match(/(?:coupon|code|promo)\s+([a-z0-9_-]{3,30})/i);
  if (m) return m[1].toUpperCase();
  const known = text.match(/\b(WELCOME10|VELO25|AURA25|SAVE15)\b/i);
  return known ? known[1].toUpperCase() : undefined;
};

export const runLocalAssistant = async (
  input: AssistantChatInput,
  ctx: ToolExecutionContext,
): Promise<string> => {
  const raw = input.message.trim();
  const lower = raw.toLowerCase();

  // 1. Handle pending checkout confirmation / cancellation
  if (ctx.pendingCheckout) {
    if (
      /^(yes|yeah|yep|confirm|confirm order|place order|proceed|ok|okay|sure|hae|ha|order koro|confirm koro)\b/i.test(
        lower,
      )
    ) {
      const res = await confirmAndPlaceOrderTool(ctx);
      if (res.ok && ctx.orderCreated) {
        return `Your order is placed! Order #${ctx.orderCreated.id.slice(0, 8).toUpperCase()} for $${ctx.orderCreated.grandTotal.toFixed(2)} has been confirmed. A confirmation email is on its way.`;
      }
      return res.message || "I could not place the order right now.";
    }

    if (/^(no|nope|cancel|stop|na|bad dao)\b/i.test(lower)) {
      ctx.checkoutPreview = null;
      return "No problem — I cancelled the checkout preview. Your items are still in your bag whenever you're ready.";
    }
  }

  // 2. Greeting / Help
  if (/^(hi|hello|hey|salam|assalamu|help|what can you do)\b/i.test(lower)) {
    return "Hi! I'm Velocity AI, your personal shopping assistant. Tell me what workspace gear you're looking for, ask what's on sale, add items to your bag, or say checkout when you're ready to order.";
  }

  // 3. Checkout / Purchase intent
  if (/\b(checkout|check out|place order|buy now|purchase|order now|order it|order this|order them|order for me|buy it|buy these|order koro|kino)\b/i.test(lower)) {
    const couponCode = extractCouponCode(raw);
    const res = await prepareCheckoutTool(ctx, { couponCode });
    if (res.requiresAuth) {
      return "Please sign in first so I can prepare your checkout with your saved shipping address.";
    }
    if (res.needsAddress) {
      return "You don't have a saved shipping address yet. I'll open the checkout page so you can enter your delivery details.";
    }
    if (!res.ok || !ctx.checkoutPreview) {
      return res.message || "Your bag is empty — tell me which product you'd like to add first.";
    }
    const p = ctx.checkoutPreview;
    const discountNote =
      p.discount > 0 && p.couponCode
        ? ` with ${p.couponCode} saving $${p.discount.toFixed(2)}`
        : "";
    return `Ready to place your order! Total is $${p.grandTotal.toFixed(2)}${discountNote}, Cash on Delivery to ${p.shippingAddress}. Say "confirm order" or tap Confirm below.`;
  }

  // 4. Coupon validation
  if (/\b(coupon|promo|code)\b/i.test(lower)) {
    const code = extractCouponCode(raw);
    if (!code) {
      return "Tell me the promo code you want to check — for example, try saying 'apply code WELCOME10'.";
    }
    const res = await validateCouponTool(ctx, { code });
    if (!res.valid) {
      return res.message || `Sorry, ${code} isn't valid right now.`;
    }
    return `Great news! ${res.code} is valid and saves you $${Number(res.discount ?? 0).toFixed(2)} on your current bag. Say "checkout with ${res.code}" when you're ready!`;
  }

  // 5. Remove from cart
  if (/\b(remove|delete|drop)\b/i.test(lower)) {
    const cleaned = raw
      .replace(/\b(remove|delete|drop|from|my|the|bag|cart|please)\b/gi, " ")
      .trim();
    const res = await removeFromCartTool(ctx, { productName: cleaned });
    if (res.ok) {
      return `Removed ${res.removed} from your bag. Your subtotal is now $${Number(res.cartSubtotal).toFixed(2)}.`;
    }
    return res.message || "Tell me which item you'd like to remove from your bag.";
  }

  // 6. Add to cart
  if (/\b(add|put|get me|i want|lagbe|nao)\b/i.test(lower)) {
    const qty = extractQuantity(lower);
    const cleaned = raw
      .replace(
        /\b(add|put|get me|i want|to|into|my|the|bag|cart|please|one|two|three|four|five|ekta|duita|tinta|a|an|lagbe|nao|[1-9])\b/gi,
        " ",
      )
      .trim();
    if (!cleaned) {
      return "Which product would you like me to add to your bag?";
    }
    const res = await addToCartTool(ctx, { productName: cleaned, quantity: qty });
    if (res.ok && res.added) {
      const freeShipNote =
        Number(res.cartSubtotal) >= 100
          ? " You qualify for free express shipping!"
          : ` Add $${(100 - Number(res.cartSubtotal)).toFixed(2)} more for free shipping.`;
      return `Added ${res.added.quantity} × ${res.added.name} to your bag. Your subtotal is $${Number(res.cartSubtotal).toFixed(2)}.${freeShipNote}`;
    }
    return res.message || `I couldn't find "${cleaned}" in our catalog.`;
  }

  // 7. View cart / bag
  if (/\b(cart|bag)\b/i.test(lower) && /\b(show|view|open|what|check|my)\b/i.test(lower)) {
    const cart = await getCartTool(ctx);
    ctx.uiAction = "OPEN_BAG";
    if (cart.items.length === 0) {
      return "Opening your bag — it's currently empty. Tell me what workspace gear you'd like to see!";
    }
    const list = cart.items.map((i) => `${i.quantity} ${i.name}`).join(", ");
    return `Opening your bag! You have ${cart.itemCount} item${cart.itemCount === 1 ? "" : "s"}: ${list}. Subtotal is $${cart.subtotal.toFixed(2)}.`;
  }

  // 8. Navigation shortcuts
  if (/\b(my orders|order history|track order|orders page)\b/i.test(lower)) {
    navigatePageTool(ctx, { page: "orders" });
    return "Opening your orders page.";
  }
  if (/\b(wishlist|saved items)\b/i.test(lower)) {
    navigatePageTool(ctx, { page: "wishlist" });
    return "Opening your saved items.";
  }
  if (/\b(profile|account settings|my account)\b/i.test(lower)) {
    navigatePageTool(ctx, { page: "profile" });
    return "Opening your account settings.";
  }
  if (/\b(go home|home page|main page)\b/i.test(lower)) {
    navigatePageTool(ctx, { page: "home" });
    return "Taking you back to the home page.";
  }
  if (/^(open|view|details of|show me the)\s+/i.test(lower)) {
    const target = raw
      .replace(/^(open|view|details of|show me the)\s+/i, "")
      .replace(/[?!.]/g, "")
      .trim();
    if (target && !/\b(deals|sale|all|products|under|below)\b/i.test(target)) {
      const opened = await openProductTool(ctx, { productName: target });
      if (opened.ok && opened.product) {
        return `Opening ${opened.product.name} ($${opened.product.price.toFixed(2)}).`;
      }
    }
  }

  // 9. Deals / Sale or Product Search
  const dealsOnly = /\b(deal|deals|sale|discount|offer|offers|cheapest)\b/i.test(lower);
  const inStock = /\b(in stock|available)\b/i.test(lower);
  const maxPrice = extractMaxPrice(lower);
  const minPrice = extractMinPrice(lower);

  const query = raw
    .replace(/[?!.,'’"]/g, " ")
    .replace(
      /\b(show|me|find|search|looking|for|some|any|all|products|items|gear|whats|what|is|s|on|sale|deals|deal|discount|offer|offers|under|below|less|than|over|above|more|dollars|usd|in|stock|available|please|dekhao|kothay|\$?\d+)\b/gi,
      " ",
    )
    .replace(/\s+/g, " ")
    .trim();

  const res = await searchProductsTool(ctx, {
    query: query || undefined,
    maxPrice,
    minPrice,
    dealsOnly: dealsOnly || undefined,
    inStock: inStock || undefined,
    limit: 6,
  });

  if (res.count === 0) {
    return "I couldn't find any matching products for that filter. Try asking for keyboards, headphones, desk lamps, or what's on sale!";
  }

  const topNames = res.products
    .slice(0, 3)
    .map((p) => `${p.name} ($${p.price.toFixed(0)})`)
    .join(", ");

  return `I found ${res.count} product${res.count === 1 ? "" : "s"} for you, including ${topNames}. Tap any card below or tell me which one to add to your bag!`;
};
