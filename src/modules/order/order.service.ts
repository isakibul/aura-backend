import { recordAuditLog } from "@/lib/audit";
import { AuthenticatedUser, isAdmin, isAdminViewer } from "@/lib/auth";
import { HttpError } from "@/lib/httpError";
import { prisma } from "@/lib/prisma";
import {
  getCartItems,
  handleClearCartEvent,
} from "@/modules/cart/cart.service";
import { evaluateCoupon } from "@/modules/coupon/coupon.service";
import { dispatchEmailEvent } from "@/modules/email/email.service";

const FREE_SHIPPING_THRESHOLD = 100;
const FLAT_SHIPPING_FEE = 10;

type CheckoutSideEffects = {
  orderId: string;
  cartSessionId: string;
  recipient: string;
  grandTotal: unknown;
};

export type ShippingSnapshot = {
  shippingName?: string;
  shippingPhone?: string;
  shippingAddress?: string;
  paymentMethod?: string;
  couponCode?: string;
};

const findOrderByCartSession = (cartSessionId: string) => {
  return prisma.order.findUnique({
    where: { cartSessionId },
    include: { orderItems: true },
  });
};

export type CheckoutResult =
  | {
      status: "created";
      order: Awaited<ReturnType<typeof findOrderByCartSession>>;
    }
  | {
      status: "exists";
      order: Awaited<ReturnType<typeof findOrderByCartSession>>;
    }
  | { status: "forbidden" }
  | { status: "empty_cart" }
  | { status: "invalid_coupon"; message: string };

export const runCheckoutSideEffects = async ({
  orderId,
  cartSessionId,
  recipient,
  grandTotal,
}: CheckoutSideEffects) => {
  dispatchEmailEvent({
    eventId: `${orderId}:email`,
    recipient,
    subject: "Order Confirmation — NextGear",
    body: `Thank you for your order!\n\nOrder ID: ${orderId}\nOrder Total: $${Number(grandTotal).toFixed(2)}\n\nWe will notify you once your order is confirmed and shipped.`,
    source: "Checkout",
  });

  await handleClearCartEvent({
    eventId: `${orderId}:clear-cart`,
    cartSessionId,
    finalized: true,
  }).catch((err) => {
    console.error(`[order] Failed to clear cart for order ${orderId}:`, err);
  });
};

const returnExistingOrder = async (
  cartSessionId: string,
  user: AuthenticatedUser,
) => {
  const existingOrder = await findOrderByCartSession(cartSessionId);
  if (!existingOrder) {
    return null;
  }

  if (existingOrder.userId !== user.id) {
    return { status: "forbidden" as const };
  }

  await runCheckoutSideEffects({
    orderId: existingOrder.id,
    cartSessionId,
    recipient: existingOrder.userEmail,
    grandTotal: existingOrder.grandTotal,
  });

  return {
    status: "exists" as const,
    order: existingOrder,
  };
};

export const checkoutCart = async (
  cartSessionId: string,
  user: AuthenticatedUser,
  shipping?: ShippingSnapshot,
): Promise<CheckoutResult> => {
  const existingOrder = await returnExistingOrder(cartSessionId, user);
  if (existingOrder) {
    return existingOrder;
  }

  const cartItems = await getCartItems(cartSessionId);
  if (cartItems.length === 0) {
    return { status: "empty_cart" };
  }

  const productIds = Array.from(new Set(cartItems.map((i) => i.productId)));
  const products = await prisma.product.findMany({
    where: { id: { in: productIds } },
  });
  const productById = new Map(products.map((p) => [p.id, p]));

  const productDetails = cartItems.map((item) => {
    const product = productById.get(item.productId);

    if (!product) {
      throw new HttpError(404, `Product ${item.productId} not found`);
    }

    if (product.status !== "PUBLISHED") {
      throw new HttpError(
        400,
        `Product "${product.name}" is no longer available`,
      );
    }

    const unitPrice = Number(product.price);
    return {
      productId: product.id,
      productName: product.name,
      sku: product.sku,
      price: unitPrice,
      quantity: item.quantity,
      total: unitPrice * item.quantity,
    };
  });

  const subtotal = Number(
    productDetails.reduce((acc, item) => acc + item.total, 0).toFixed(2),
  );

  let discount = 0;
  let appliedCouponCode: string | null = null;
  let appliedCouponLimit: number | null = null;
  if (shipping?.couponCode) {
    const evalResult = await evaluateCoupon(shipping.couponCode, subtotal);
    if (!evalResult.valid) {
      return { status: "invalid_coupon", message: evalResult.message };
    }
    discount = evalResult.discount;
    appliedCouponCode = evalResult.coupon.code;
    appliedCouponLimit = evalResult.coupon.usageLimit;
  }

  const discountedSubtotal = Math.max(0, subtotal - discount);
  const shippingFee =
    discountedSubtotal >= FREE_SHIPPING_THRESHOLD ? 0 : FLAT_SHIPPING_FEE;
  const tax = 0;
  const grandTotal = Number((discountedSubtotal + shippingFee + tax).toFixed(2));

  try {
    const order = await prisma.$transaction(async (tx) => {
      if (appliedCouponCode) {
        const now = new Date();
        const updated = await tx.coupon.updateMany({
          where: {
            code: appliedCouponCode,
            active: true,
            OR: [{ expiresAt: null }, { expiresAt: { gt: now } }],
            ...(appliedCouponLimit !== null
              ? { usedCount: { lt: appliedCouponLimit } }
              : {}),
          },
          data: { usedCount: { increment: 1 } },
        });
        if (updated.count === 0) {
          throw new Error("COUPON_EXHAUSTED");
        }
      }

      return tx.order.create({
        data: {
          cartSessionId,
          userId: user.id,
          userName: user.name,
          userEmail: user.email,
          ...(shipping?.shippingName
            ? { shippingName: shipping.shippingName }
            : {}),
          ...(shipping?.shippingPhone
            ? { shippingPhone: shipping.shippingPhone }
            : {}),
          ...(shipping?.shippingAddress
            ? { shippingAddress: shipping.shippingAddress }
            : {}),
          ...(shipping?.paymentMethod
            ? { paymentMethod: shipping.paymentMethod }
            : {}),
          subtotal,
          discount,
          shippingFee,
          tax,
          grandTotal,
          ...(appliedCouponCode ? { couponCode: appliedCouponCode } : {}),
          orderItems: {
            create: productDetails.map((item) => ({ ...item })),
          },
        },
        include: { orderItems: true },
      });
    });

    await runCheckoutSideEffects({
      orderId: order.id,
      cartSessionId,
      recipient: user.email,
      grandTotal,
    });

    return { status: "created", order };
  } catch (error) {
    if (error instanceof Error && error.message === "COUPON_EXHAUSTED") {
      return {
        status: "invalid_coupon",
        message: "Coupon is no longer available or usage limit has been reached",
      };
    }
    if (typeof error === "object" && error && "code" in error) {
      const code = (error as { code?: string }).code;
      if (code === "P2002") {
        const existingAfterRace = await returnExistingOrder(
          cartSessionId,
          user,
        );
        if (existingAfterRace) {
          return existingAfterRace;
        }
      }
    }

    throw error;
  }
};

export const listOrders = async ({
  user,
  page,
  limit,
}: {
  user: AuthenticatedUser;
  page: number;
  limit: number;
}) => {
  const where = isAdminViewer(user) ? {} : { userId: user.id };
  const [orders, total] = await Promise.all([
    prisma.order.findMany({
      where,
      include: { orderItems: true },
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * limit,
      take: limit,
    }),
    prisma.order.count({ where }),
  ]);

  return {
    orders,
    meta: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  };
};

export const getAuthorizedOrderById = async (
  id: string,
  user: AuthenticatedUser,
) => {
  const order = await prisma.order.findUnique({
    where: { id },
    include: { orderItems: true },
  });

  if (!order) {
    return { status: "not_found" as const };
  }
  if (!isAdminViewer(user) && order.userId !== user.id) {
    return { status: "forbidden" as const };
  }

  return { status: "found" as const, order };
};

type PrismaTx = Parameters<Parameters<typeof prisma.$transaction>[0]>[0];

const ALLOWED_STATUS_TRANSITIONS: Record<string, Set<string>> = {
  PENDING: new Set(["PENDING", "CONFIRMED", "SHIPPED", "DELIVERED", "CANCELLED"]),
  CONFIRMED: new Set(["CONFIRMED", "SHIPPED", "DELIVERED", "CANCELLED"]),
  SHIPPED: new Set(["SHIPPED", "DELIVERED"]),
  DELIVERED: new Set(["DELIVERED"]),
  CANCELLED: new Set(["CANCELLED"]),
};

const restoreOrderInventory = async (
  items: { productId: string; quantity: number }[],
  db: PrismaTx | typeof prisma = prisma,
) => {
  for (const item of items) {
    if (item.quantity <= 0) continue;
    const inv = await db.inventory.findUnique({
      where: { productId: item.productId },
      select: { id: true },
    });
    if (!inv) continue;
    const updated = await db.inventory.update({
      where: { id: inv.id },
      data: {
        quantity: { increment: item.quantity },
      },
      select: { id: true, quantity: true },
    });
    await db.history.create({
      data: {
        inventoryId: updated.id,
        actionType: "In",
        quantityChanged: item.quantity,
        lastQuantity: updated.quantity - item.quantity,
        newQuantity: updated.quantity,
      },
    });
  }
};

export const cancelOrderById = async (
  id: string,
  user: AuthenticatedUser,
  reason?: string,
) => {
  const existing = await getAuthorizedOrderById(id, user);
  if (existing.status !== "found") {
    return existing;
  }

  if (
    existing.order.status !== "PENDING" &&
    existing.order.status !== "CONFIRMED"
  ) {
    return {
      status: "invalid_state" as const,
      message: `Cannot cancel order in ${existing.order.status} status`,
    };
  }

  const order = await prisma.$transaction(async (tx) => {
    const updated = await tx.order.updateMany({
      where: {
        id,
        status: { in: ["PENDING", "CONFIRMED"] },
      },
      data: {
        status: "CANCELLED",
        cancelledAt: new Date(),
        ...(reason ? { cancelReason: reason } : {}),
      },
    });

    if (updated.count === 0) {
      return null;
    }

    await restoreOrderInventory(existing.order.orderItems, tx);

    return tx.order.findUnique({
      where: { id },
      include: { orderItems: true },
    });
  });

  if (!order) {
    return {
      status: "invalid_state" as const,
      message: "Order status has already changed and can no longer be cancelled",
    };
  }

  dispatchEmailEvent({
    eventId: `${order.id}:status:CANCELLED`,
    recipient: order.userEmail,
    subject: `Order Cancelled (${order.id.slice(0, 8)}) — NextGear`,
    body: `Your order ${order.id} has been cancelled.${reason ? `\nReason: ${reason}` : ""}\nReserved items have been returned to stock.`,
    source: "OrderStatus",
  });

  if (isAdmin(user)) {
    recordAuditLog({
      actor: user,
      action: "CANCEL_ORDER",
      entity: "Order",
      entityId: order.id,
      metadata: { reason: reason ?? null },
    });
  }

  return { status: "cancelled" as const, order };
};

const statusEmailCopy: Record<
  string,
  { subject: (id: string) => string; body: (order: { id: string; carrier?: string | null; trackingNumber?: string | null }) => string }
> = {
  CONFIRMED: {
    subject: (id) => `Order Confirmed (${id.slice(0, 8)}) — NextGear`,
    body: (o) => `Good news! Your order ${o.id} has been confirmed and is being prepared for dispatch.`,
  },
  SHIPPED: {
    subject: (id) => `Order Shipped (${id.slice(0, 8)}) — NextGear`,
    body: (o) =>
      `Your order ${o.id} is on its way!${o.carrier ? `\nCarrier: ${o.carrier}` : ""}${o.trackingNumber ? `\nTracking Number: ${o.trackingNumber}` : ""}`,
  },
  DELIVERED: {
    subject: (id) => `Order Delivered (${id.slice(0, 8)}) — NextGear`,
    body: (o) => `Your order ${o.id} has been delivered. We hope you enjoy your NextGear essentials!`,
  },
  CANCELLED: {
    subject: (id) => `Order Cancelled (${id.slice(0, 8)}) — NextGear`,
    body: (o) => `Your order ${o.id} has been cancelled.`,
  },
};

export const updateOrderStatusById = async (
  id: string,
  status: "PENDING" | "CONFIRMED" | "SHIPPED" | "DELIVERED" | "CANCELLED",
  user: AuthenticatedUser,
  tracking?: { trackingNumber?: string | null; carrier?: string | null },
) => {
  if (!isAdmin(user)) {
    return { status: "forbidden" as const };
  }

  const existing = await prisma.order.findUnique({
    where: { id },
    include: { orderItems: true },
  });
  if (!existing) {
    return { status: "not_found" as const };
  }

  const allowedNext = ALLOWED_STATUS_TRANSITIONS[existing.status];
  if (!allowedNext || !allowedNext.has(status)) {
    return {
      status: "invalid_state" as const,
      message: `Cannot transition order from ${existing.status} to ${status}`,
    };
  }

  const order = await prisma.$transaction(async (tx) => {
    const updated = await tx.order.updateMany({
      where: { id, status: existing.status },
      data: {
        status,
        ...(tracking?.trackingNumber !== undefined
          ? { trackingNumber: tracking.trackingNumber }
          : {}),
        ...(tracking?.carrier !== undefined ? { carrier: tracking.carrier } : {}),
        ...(status === "CANCELLED" && !existing.cancelledAt
          ? { cancelledAt: new Date() }
          : {}),
      },
    });

    if (updated.count === 0) {
      return null;
    }

    if (status === "CANCELLED" && existing.status !== "CANCELLED") {
      await restoreOrderInventory(existing.orderItems, tx);
    }

    return tx.order.findUnique({
      where: { id },
      include: { orderItems: true },
    });
  });

  if (!order) {
    return {
      status: "invalid_state" as const,
      message: "Order status was modified concurrently. Please retry.",
    };
  }

  if (status !== existing.status && statusEmailCopy[status]) {
    const copy = statusEmailCopy[status];
    dispatchEmailEvent({
      eventId: `${order.id}:status:${status}:${Date.now()}`,
      recipient: order.userEmail,
      subject: copy.subject(order.id),
      body: copy.body(order),
      source: "OrderStatus",
    });
  }

  recordAuditLog({
    actor: user,
    action: "UPDATE_ORDER_STATUS",
    entity: "Order",
    entityId: order.id,
    metadata: {
      from: existing.status,
      to: status,
      trackingNumber: order.trackingNumber,
      carrier: order.carrier,
    },
  });

  return { status: "updated" as const, order };
};

export const getOrderAnalytics = async (days = 14) => {
  const safeDays = Math.min(Math.max(days, 7), 90);
  const since = new Date();
  since.setDate(since.getDate() - (safeDays - 1));
  since.setHours(0, 0, 0, 0);

  const [orders, lowStockCount] = await Promise.all([
    prisma.order.findMany({
      include: { orderItems: true },
      orderBy: { createdAt: "desc" },
    }),
    prisma.inventory.count({ where: { quantity: { lte: 5 } } }),
  ]);

  const activeOrders = orders.filter((o) => o.status !== "CANCELLED");
  const totalRevenue = activeOrders.reduce(
    (sum, o) => sum + Number(o.grandTotal),
    0,
  );
  const averageOrderValue =
    activeOrders.length > 0 ? totalRevenue / activeOrders.length : 0;

  // Daily series for last `safeDays` days
  const seriesMap = new Map<string, { date: string; revenue: number; orders: number }>();
  for (let i = 0; i < safeDays; i++) {
    const d = new Date(since);
    d.setDate(since.getDate() + i);
    const key = d.toISOString().slice(0, 10);
    seriesMap.set(key, { date: key, revenue: 0, orders: 0 });
  }

  for (const order of activeOrders) {
    const key = order.createdAt.toISOString().slice(0, 10);
    const bucket = seriesMap.get(key);
    if (bucket) {
      bucket.revenue = Number((bucket.revenue + Number(order.grandTotal)).toFixed(2));
      bucket.orders += 1;
    }
  }

  // Status breakdown
  const statusBreakdown = orders.reduce<Record<string, number>>((acc, o) => {
    acc[o.status] = (acc[o.status] || 0) + 1;
    return acc;
  }, {});

  // Top-selling products
  const productTotals = new Map<
    string,
    { productId: string; productName: string; sku: string; unitsSold: number; revenue: number }
  >();
  for (const order of activeOrders) {
    for (const item of order.orderItems) {
      const curr = productTotals.get(item.productId) ?? {
        productId: item.productId,
        productName: item.productName,
        sku: item.sku,
        unitsSold: 0,
        revenue: 0,
      };
      curr.unitsSold += item.quantity;
      curr.revenue = Number((curr.revenue + Number(item.total)).toFixed(2));
      productTotals.set(item.productId, curr);
    }
  }

  const topProducts = Array.from(productTotals.values())
    .sort((a, b) => b.revenue - a.revenue)
    .slice(0, 5);

  return {
    totalRevenue: Number(totalRevenue.toFixed(2)),
    totalOrders: orders.length,
    activeOrders: activeOrders.length,
    averageOrderValue: Number(averageOrderValue.toFixed(2)),
    lowStockCount,
    statusBreakdown,
    revenueSeries: Array.from(seriesMap.values()),
    topProducts,
  };
};

const csvEscape = (value: unknown) => {
  const raw = String(value ?? "");
  const safe = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
  if (/[",\n\r]/.test(safe)) {
    return `"${safe.replace(/"/g, '""')}"`;
  }
  return safe;
};

export const exportOrdersCsv = async () => {
  const orders = await prisma.order.findMany({
    include: { orderItems: true },
    orderBy: { createdAt: "desc" },
    take: 10000,
  });

  const headers = [
    "Order ID",
    "Date",
    "Status",
    "Customer Name",
    "Customer Email",
    "Items",
    "Subtotal",
    "Discount",
    "Shipping",
    "Grand Total",
    "Coupon",
    "Carrier",
    "Tracking",
  ];

  const rows = orders.map((o) => [
    o.id,
    o.createdAt.toISOString(),
    o.status,
    o.userName,
    o.userEmail,
    o.orderItems.map((i) => `${i.productName} x${i.quantity}`).join("; "),
    Number(o.subtotal).toFixed(2),
    Number(o.discount).toFixed(2),
    Number(o.shippingFee).toFixed(2),
    Number(o.grandTotal).toFixed(2),
    o.couponCode ?? "",
    o.carrier ?? "",
    o.trackingNumber ?? "",
  ]);

  return [headers, ...rows].map((row) => row.map(csvEscape).join(",")).join("\n");
};
