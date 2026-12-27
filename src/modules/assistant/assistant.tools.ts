import { AuthenticatedUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import {
  addCartItem,
  ensureCartSession,
  getCartItems,
} from "@/modules/cart/cart.service";
import { evaluateCoupon } from "@/modules/coupon/coupon.service";
import { checkoutCart } from "@/modules/order/order.service";
import {
  listProducts,
  serializeProduct,
} from "@/modules/product/product.service";
import type { PendingCheckout } from "./assistant.schema";

const FREE_SHIPPING_THRESHOLD = 100;
const FLAT_SHIPPING_FEE = 10;

export type AssistantProductCard = {
  id: string;
  slug: string | null;
  sku: string;
  name: string;
  brand: string | null;
  price: number;
  compareAtPrice: number | null;
  imageUrl: string | null;
  inventoryId: string | null;
  stock: number;
  averageRating: number;
  reviewCount: number;
  categoryName: string | null;
};

export type AssistantOrderSummary = {
  id: string;
  grandTotal: number;
  status: string;
  itemCount: number;
};

export type ToolExecutionContext = {
  user: AuthenticatedUser | null;
  cartSessionId: string | null;
  currentPath: string | null;
  pendingCheckout: PendingCheckout | null;
  products: AssistantProductCard[];
  checkoutPreview: PendingCheckout | null;
  orderCreated: AssistantOrderSummary | null;
  cartUpdated: boolean;
  navigateTo: string | null;
  uiAction: "OPEN_BAG" | "CLOSE_BAG" | null;
  requiresAuth: boolean;
};

const toProductCard = (
  p: ReturnType<typeof serializeProduct> & {
    stock?: number;
    averageRating?: number;
    reviewCount?: number;
    category?: { name: string } | null;
  },
): AssistantProductCard => ({
  id: p.id,
  slug: p.slug ?? null,
  sku: p.sku,
  name: p.name,
  brand: p.brand ?? null,
  price: p.price,
  compareAtPrice: p.compareAtPrice ?? null,
  imageUrl: p.imageUrl ?? null,
  inventoryId: p.inventoryId ?? null,
  stock: p.stock ?? 0,
  averageRating: p.averageRating ?? 0,
  reviewCount: p.reviewCount ?? 0,
  categoryName: p.category?.name ?? null,
});

export const getPublishedCatalogSnapshot = async () => {
  const { products } = await listProducts({
    page: 1,
    limit: 50,
    status: "PUBLISHED",
    sort: "newest",
  });
  return products.map((p) => toProductCard(serializeProduct(p)));
};

export const findBestMatchingProduct = async (identifier: string) => {
  const q = identifier.trim();
  if (!q) return null;

  const catalog = await getPublishedCatalogSnapshot();
  const lower = q.toLowerCase();

  const exact = catalog.find(
    (p) =>
      p.id === q ||
      p.sku.toLowerCase() === lower ||
      p.slug?.toLowerCase() === lower ||
      p.name.toLowerCase() === lower,
  );
  if (exact) return exact;

  const substring = catalog.find(
    (p) =>
      p.name.toLowerCase().includes(lower) ||
      lower.includes(p.name.toLowerCase()),
  );
  if (substring) return substring;

  const tokens = lower
    .split(/[^a-z0-9]+/)
    .filter((t) => t.length >= 2 && !["the", "and", "for", "with", "add", "buy", "bag", "cart"].includes(t));
  if (tokens.length === 0) return null;

  let best: AssistantProductCard | null = null;
  let bestScore = 0;

  for (const p of catalog) {
    const haystack = `${p.name} ${p.brand || ""} ${p.categoryName || ""} ${p.sku}`.toLowerCase();
    let score = 0;
    for (const token of tokens) {
      if (haystack.includes(token)) score += 1;
    }
    if (score > bestScore) {
      bestScore = score;
      best = p;
    }
  }

  return bestScore > 0 ? best : null;
};

export const searchProductsTool = async (
  ctx: ToolExecutionContext,
  args: {
    query?: string;
    category?: string;
    minPrice?: number;
    maxPrice?: number;
    dealsOnly?: boolean;
    inStock?: boolean;
    limit?: number;
  },
) => {
  const { products } = await listProducts({
    page: 1,
    limit: args.dealsOnly ? 50 : Math.min(args.limit || 6, 12),
    status: "PUBLISHED",
    search: args.query?.trim() || undefined,
    category: args.category?.trim() || undefined,
    minPrice: args.minPrice,
    maxPrice: args.maxPrice,
    inStock: args.inStock,
    sort: "newest",
  });

  let cards = products.map((p) => toProductCard(serializeProduct(p)));
  if (args.dealsOnly) {
    cards = cards
      .filter((p) => p.compareAtPrice !== null && p.compareAtPrice > p.price)
      .slice(0, Math.min(args.limit || 6, 12));
  }

  // If strict search returned empty, do a friendly token match against full catalog
  if (cards.length === 0 && args.query) {
    const full = await getPublishedCatalogSnapshot();
    const tokens = args.query
      .toLowerCase()
      .split(/[^a-z0-9]+/)
      .filter((t) => t.length >= 2);
    cards = full
      .filter((p) => {
        if (args.maxPrice !== undefined && p.price > args.maxPrice) return false;
        if (args.minPrice !== undefined && p.price < args.minPrice) return false;
        if (args.inStock && p.stock <= 0) return false;
        if (
          args.dealsOnly &&
          !(p.compareAtPrice !== null && p.compareAtPrice > p.price)
        ) {
          return false;
        }
        const text = `${p.name} ${p.brand || ""} ${p.categoryName || ""}`.toLowerCase();
        return tokens.some((t) => text.includes(t));
      })
      .slice(0, 6);
  }

  ctx.products = cards;

  // Navigate the live storefront catalog to match the user's voice search/filters
  const params = new URLSearchParams();
  if (args.query?.trim()) params.set("search", args.query.trim());
  if (args.category?.trim()) params.set("category", args.category.trim());
  if (args.minPrice !== undefined) params.set("minPrice", String(args.minPrice));
  if (args.maxPrice !== undefined) params.set("maxPrice", String(args.maxPrice));
  if (args.dealsOnly) params.set("deals", "1");
  if (args.inStock) params.set("inStock", "1");
  const qs = params.toString();
  ctx.navigateTo = qs ? `/?${qs}#catalog` : "/#catalog";

  return {
    count: cards.length,
    products: cards.map((p) => ({
      id: p.id,
      name: p.name,
      price: p.price,
      compareAtPrice: p.compareAtPrice,
      stock: p.stock,
      category: p.categoryName,
      rating: p.averageRating,
    })),
  };
};

export const getCartTool = async (ctx: ToolExecutionContext) => {
  if (!ctx.cartSessionId) {
    return { items: [], subtotal: 0, itemCount: 0 };
  }

  const rawItems = await getCartItems(ctx.cartSessionId);
  if (rawItems.length === 0) {
    return { items: [], subtotal: 0, itemCount: 0 };
  }

  const products = await prisma.product.findMany({
    where: { id: { in: rawItems.map((i) => i.productId) } },
    select: { id: true, name: true, price: true, sku: true },
  });
  const map = new Map(products.map((p) => [p.id, p]));

  const items = rawItems
    .map((item) => {
      const p = map.get(item.productId);
      if (!p) return null;
      const price = Number(p.price);
      return {
        productId: p.id,
        name: p.name,
        sku: p.sku,
        quantity: item.quantity,
        price,
        total: Number((price * item.quantity).toFixed(2)),
      };
    })
    .filter((i): i is NonNullable<typeof i> => Boolean(i));

  const subtotal = Number(
    items.reduce((sum, i) => sum + i.total, 0).toFixed(2),
  );
  const itemCount = items.reduce((sum, i) => sum + i.quantity, 0);

  return { items, subtotal, itemCount };
};

export const openProductTool = async (
  ctx: ToolExecutionContext,
  args: { productId?: string; productName?: string },
) => {
  const lookup = args.productId || args.productName || "";
  const product = await findBestMatchingProduct(lookup);
  if (!product) {
    return {
      ok: false,
      message: `Could not find a product matching "${lookup}".`,
    };
  }
  ctx.products = [product];
  ctx.navigateTo = `/products/${product.slug || product.id}`;
  return {
    ok: true,
    product: {
      id: product.id,
      name: product.name,
      price: product.price,
      stock: product.stock,
      url: ctx.navigateTo,
    },
  };
};

export const navigatePageTool = (
  ctx: ToolExecutionContext,
  args: { page: string },
) => {
  const target = args.page.trim().toLowerCase();
  switch (target) {
    case "home":
    case "shop":
    case "catalog":
      ctx.navigateTo = "/";
      return { ok: true, destination: "/" };
    case "deals":
    case "sale":
      ctx.navigateTo = "/?deals=1#catalog";
      return { ok: true, destination: "/?deals=1#catalog" };
    case "bag":
      ctx.uiAction = "OPEN_BAG";
      return { ok: true, destination: "bag-drawer" };
    case "cart":
      ctx.navigateTo = "/cart";
      return { ok: true, destination: "/cart" };
    case "checkout":
      ctx.navigateTo = "/checkout";
      return { ok: true, destination: "/checkout" };
    case "orders":
      ctx.navigateTo = "/orders";
      return { ok: true, destination: "/orders" };
    case "wishlist":
    case "saved":
      ctx.navigateTo = "/wishlist";
      return { ok: true, destination: "/wishlist" };
    case "profile":
    case "account":
    case "settings":
      ctx.navigateTo = "/profile";
      return { ok: true, destination: "/profile" };
    default:
      return { ok: false, message: `Unknown page: ${args.page}` };
  }
};

export const addToCartTool = async (
  ctx: ToolExecutionContext,
  args: { productId?: string; productName?: string; quantity?: number },
) => {
  let lookup = args.productId || args.productName || "";
  if (
    (!lookup || /^(this|it|this one|this product)$/i.test(lookup.trim())) &&
    ctx.currentPath?.startsWith("/products/")
  ) {
    const rawSlug = ctx.currentPath.replace("/products/", "").split(/[?#]/)[0];
    try {
      lookup = decodeURIComponent(rawSlug);
    } catch {
      lookup = rawSlug;
    }
  }
  const product = await findBestMatchingProduct(lookup);
  if (!product) {
    return {
      ok: false,
      message: `Could not find a product matching "${lookup}".`,
    };
  }
  if (!product.inventoryId || product.stock <= 0) {
    return { ok: false, message: `${product.name} is currently out of stock.` };
  }

  const requestedQty = Math.max(1, Math.min(10, Math.floor(args.quantity || 1)));
  const session = await ensureCartSession(ctx.cartSessionId);
  ctx.cartSessionId = session.cartSessionId;

  const existing = await getCartItems(ctx.cartSessionId);
  const current = existing.find((i) => i.productId === product.id);
  const nextQty = (current?.quantity || 0) + requestedQty;

  try {
    const result = await addCartItem(ctx.cartSessionId, {
      productId: product.id,
      inventoryId: product.inventoryId,
      quantity: nextQty,
    });

    if (result.status === "conflict") {
      return { ok: false, message: result.message };
    }

    ctx.cartUpdated = true;
    if (!ctx.products.some((p) => p.id === product.id)) {
      ctx.products = [...ctx.products, product];
    }

    const cart = await getCartTool(ctx);
    return {
      ok: true,
      added: { name: product.name, quantity: requestedQty, totalInBag: nextQty },
      cartSubtotal: cart.subtotal,
      cartItemCount: cart.itemCount,
    };
  } catch (err) {
    return {
      ok: false,
      message: err instanceof Error ? err.message : "Could not add item to bag",
    };
  }
};

export const removeFromCartTool = async (
  ctx: ToolExecutionContext,
  args: { productId?: string; productName?: string },
) => {
  if (!ctx.cartSessionId) {
    return { ok: false, message: "Your shopping bag is currently empty." };
  }

  const lookup = args.productId || args.productName || "";
  const product = await findBestMatchingProduct(lookup);
  if (!product || !product.inventoryId) {
    return {
      ok: false,
      message: `Could not find "${lookup}" in your shopping bag.`,
    };
  }

  const existing = await getCartItems(ctx.cartSessionId);
  const inCart = existing.find((i) => i.productId === product.id);
  if (!inCart) {
    return { ok: false, message: `${product.name} is not in your shopping bag.` };
  }

  await addCartItem(ctx.cartSessionId, {
    productId: product.id,
    inventoryId: product.inventoryId,
    quantity: 0,
  });

  ctx.cartUpdated = true;
  const cart = await getCartTool(ctx);
  return {
    ok: true,
    removed: product.name,
    cartSubtotal: cart.subtotal,
    cartItemCount: cart.itemCount,
  };
};

export const validateCouponTool = async (
  ctx: ToolExecutionContext,
  args: { code: string },
) => {
  const cart = await getCartTool(ctx);
  const result = await evaluateCoupon(args.code, cart.subtotal);
  if (!result.valid) {
    return { valid: false, message: result.message };
  }
  return {
    valid: true,
    code: result.coupon.code,
    discount: result.discount,
    description: result.coupon.description,
  };
};

export const prepareCheckoutTool = async (
  ctx: ToolExecutionContext,
  args: { couponCode?: string; addressLabel?: string },
) => {
  if (!ctx.user) {
    ctx.requiresAuth = true;
    return {
      ok: false,
      requiresAuth: true,
      message: "Please sign in first so I can prepare your checkout and shipping address.",
    };
  }

  const cart = await getCartTool(ctx);
  if (cart.items.length === 0 || !ctx.cartSessionId) {
    return {
      ok: false,
      message: "Your shopping bag is empty. Add an item first before checking out.",
    };
  }

  // Resolve shipping details from saved ShippingAddress or UserProfile
  const savedAddresses = await prisma.shippingAddress.findMany({
    where: { userId: ctx.user.id },
    orderBy: [{ isDefault: "desc" }, { createdAt: "desc" }],
  });

  const requestedLabel = args.addressLabel?.trim().toLowerCase();
  const chosenAddress =
    (requestedLabel
      ? savedAddresses.find((a) =>
          a.label.toLowerCase().includes(requestedLabel),
        )
      : null) || savedAddresses[0];

  let shippingName = ctx.user.name;
  let shippingPhone = "";
  let shippingAddress = "";

  if (chosenAddress) {
    shippingName = chosenAddress.recipientName;
    shippingPhone = chosenAddress.phone;
    shippingAddress = [
      chosenAddress.street,
      chosenAddress.city,
      chosenAddress.postalCode,
      chosenAddress.country,
    ]
      .filter(Boolean)
      .join(", ");
  } else {
    const profile = await prisma.userProfile.findUnique({
      where: { authUserId: ctx.user.id },
    });
    if (profile?.name) shippingName = profile.name;
    if (profile?.phone) shippingPhone = profile.phone;
    if (profile?.address) shippingAddress = profile.address;
  }

  if (!shippingAddress || !shippingPhone) {
    ctx.navigateTo = "/checkout";
    return {
      ok: false,
      needsAddress: true,
      message:
        "You don't have a saved shipping address and phone number yet. I can open the checkout page for you to enter your delivery details.",
    };
  }

  let discount = 0;
  let appliedCouponCode: string | null = null;
  let couponError: string | null = null;

  if (args.couponCode?.trim()) {
    const couponResult = await evaluateCoupon(args.couponCode, cart.subtotal);
    if (couponResult.valid) {
      discount = couponResult.discount;
      appliedCouponCode = couponResult.coupon.code;
    } else {
      couponError = couponResult.message;
    }
  }

  const afterDiscount = Math.max(0, cart.subtotal - discount);
  const shippingFee = afterDiscount >= FREE_SHIPPING_THRESHOLD ? 0 : FLAT_SHIPPING_FEE;
  const grandTotal = Number((afterDiscount + shippingFee).toFixed(2));

  const preview: PendingCheckout = {
    cartSessionId: ctx.cartSessionId,
    shippingName,
    shippingPhone,
    shippingAddress,
    couponCode: appliedCouponCode,
    subtotal: cart.subtotal,
    discount,
    shippingFee,
    grandTotal,
    paymentMethod: "COD",
    items: cart.items.map((i) => ({
      productId: i.productId,
      name: i.name,
      quantity: i.quantity,
      price: i.price,
      total: i.total,
    })),
  };

  ctx.checkoutPreview = preview;

  return {
    ok: true,
    couponError,
    checkoutPreview: preview,
    instruction:
      "Ask the user to confirm placing this order. Do NOT call confirm_and_place_order until they explicitly say yes or confirm.",
  };
};

export const confirmAndPlaceOrderTool = async (ctx: ToolExecutionContext) => {
  if (!ctx.user) {
    ctx.requiresAuth = true;
    return {
      ok: false,
      requiresAuth: true,
      message: "Please sign in to place your order.",
    };
  }

  const pending = ctx.pendingCheckout;
  if (!pending) {
    return {
      ok: false,
      message:
        "There is no checkout summary ready to confirm yet. Please ask me to prepare checkout first.",
    };
  }

  const result = await checkoutCart(pending.cartSessionId, ctx.user, {
    shippingName: pending.shippingName,
    shippingPhone: pending.shippingPhone,
    shippingAddress: pending.shippingAddress,
    paymentMethod: pending.paymentMethod,
    couponCode: pending.couponCode || undefined,
  });

  if (result.status === "empty_cart") {
    return {
      ok: false,
      message: "Your shopping bag expired or is empty. Please add items again.",
    };
  }
  if (result.status === "invalid_coupon") {
    return { ok: false, message: result.message };
  }
  if (result.status === "forbidden" || !result.order) {
    return { ok: false, message: "Could not place this order." };
  }

  ctx.cartUpdated = true;
  ctx.cartSessionId = null;
  ctx.checkoutPreview = null;
  ctx.navigateTo = `/orders/${result.order.id}?confirmed=1`;
  ctx.orderCreated = {
    id: result.order.id,
    grandTotal: Number(result.order.grandTotal),
    status: result.order.status,
    itemCount: result.order.orderItems.reduce((sum, i) => sum + i.quantity, 0),
  };

  return {
    ok: true,
    order: ctx.orderCreated,
  };
};
