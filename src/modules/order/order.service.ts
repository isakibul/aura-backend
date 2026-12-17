import { AuthenticatedUser, isAdmin } from "@/lib/auth";
import { HttpError } from "@/lib/httpError";
import { prisma } from "@/lib/prisma";
import {
  getCartItems,
  handleClearCartEvent,
} from "@/modules/cart/cart.service";
import { dispatchEmailEvent } from "@/modules/email/email.service";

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
  | { status: "empty_cart" };

export const runCheckoutSideEffects = async ({
  orderId,
  cartSessionId,
  recipient,
  grandTotal,
}: CheckoutSideEffects) => {
  dispatchEmailEvent({
    eventId: `${orderId}:email`,
    recipient,
    subject: "Order Confirmation",
    body: `Thank you for your order. Your order id is ${orderId}. Your order total is $${String(grandTotal)}`,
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

  const productDetails = await Promise.all(
    cartItems.map(async (item) => {
      const product = await prisma.product.findUnique({
        where: { id: item.productId },
      });

      if (!product) {
        throw new HttpError(404, `Product ${item.productId} not found`);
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
    }),
  );

  const subtotal = productDetails.reduce((acc, item) => acc + item.total, 0);
  const tax = 0;
  const grandTotal = subtotal + tax;

  try {
    const order = await prisma.order.create({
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
        tax,
        grandTotal,
        orderItems: {
          create: productDetails.map((item) => ({ ...item })),
        },
      },
      include: { orderItems: true },
    });

    await runCheckoutSideEffects({
      orderId: order.id,
      cartSessionId,
      recipient: user.email,
      grandTotal,
    });

    return { status: "created", order };
  } catch (error) {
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
  const where = isAdmin(user) ? {} : { userId: user.id };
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
  if (!isAdmin(user) && order.userId !== user.id) {
    return { status: "forbidden" as const };
  }

  return { status: "found" as const, order };
};

export const cancelOrderById = async (id: string, user: AuthenticatedUser) => {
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

  const order = await prisma.order.update({
    where: { id },
    data: { status: "CANCELLED" },
    include: { orderItems: true },
  });

  return { status: "cancelled" as const, order };
};

export const updateOrderStatusById = async (
  id: string,
  status: "PENDING" | "CONFIRMED" | "SHIPPED" | "DELIVERED" | "CANCELLED",
  user: AuthenticatedUser,
) => {
  if (!isAdmin(user)) {
    return { status: "forbidden" as const };
  }

  const existing = await prisma.order.findUnique({ where: { id } });
  if (!existing) {
    return { status: "not_found" as const };
  }

  const order = await prisma.order.update({
    where: { id },
    data: { status },
    include: { orderItems: true },
  });

  return { status: "updated" as const, order };
};
