import { v4 as uuid } from "uuid";
import { CART_TTL } from "@/config";
import { HttpError } from "@/lib/httpError";
import { prisma } from "@/lib/prisma";
import { redis } from "@/lib/redis";
import { updateInventoryQuantity } from "@/modules/inventory/inventory.service";

export type CartItemInput = {
  productId: string;
  inventoryId: string;
  quantity: number;
};

export type CartItem = CartItemInput;

type StoredCartItem = {
  inventoryId: string;
  quantity: number;
};

type ClearCartOptions = {
  releaseInventory?: boolean;
};

const sessionKey = (id: string) => `sessions:${id}`;
const cartKey = (id: string) => `cart:${id}`;
const itemLockKey = (sessionId: string, productId: string) =>
  `cart:lock:${sessionId}:${productId}`;
const EVENT_DEDUPE_TTL_SECONDS = 86400;
const ITEM_LOCK_TTL_SECONDS = 10;

const parseCartItem = (value: string): StoredCartItem => {
  return JSON.parse(value) as StoredCartItem;
};

const adjustInventory = async (
  inventoryId: string,
  quantity: number,
  actionType: "In" | "Out",
) => {
  const result = await updateInventoryQuantity(inventoryId, {
    quantity,
    actionType,
  });

  if (result.status === "not_found") {
    throw new HttpError(404, "Inventory not found");
  }

  if (result.status === "insufficient") {
    throw new HttpError(400, "Insufficient inventory");
  }
};

export const ensureCartSession = async (
  requestedSessionId?: string | null,
) => {
  if (requestedSessionId) {
    const exists = await redis.exists(sessionKey(requestedSessionId));
    if (exists) {
      return { cartSessionId: requestedSessionId, created: false };
    }
  }

  const cartSessionId = uuid();
  await redis.setex(sessionKey(cartSessionId), CART_TTL, cartSessionId);

  return { cartSessionId, created: true };
};

export const addCartItem = async (
  cartSessionId: string,
  item: CartItemInput,
) => {
  if (item.quantity > 0) {
    const product = await prisma.product.findUnique({
      where: { id: item.productId },
      select: { id: true, status: true, inventoryId: true },
    });

    if (!product || product.status !== "PUBLISHED") {
      throw new HttpError(404, "Product is not available");
    }

    if (!product.inventoryId || product.inventoryId !== item.inventoryId) {
      throw new HttpError(400, "Invalid inventory item for product");
    }
  }

  const lockKey = itemLockKey(cartSessionId, item.productId);
  const lockToken = uuid();
  const acquired = await redis.set(
    lockKey,
    lockToken,
    "EX",
    ITEM_LOCK_TTL_SECONDS,
    "NX",
  );
  if (!acquired) {
    throw new HttpError(
      409,
      "Cart item is currently being updated. Please retry.",
    );
  }

  try {
    const existingItem = await redis.hget(
      cartKey(cartSessionId),
      item.productId,
    );
    const parsedExistingItem = existingItem
      ? parseCartItem(existingItem)
      : null;
    const existingQuantity = parsedExistingItem?.quantity || 0;

    if (
      parsedExistingItem &&
      parsedExistingItem.inventoryId !== item.inventoryId
    ) {
      return {
        status: "conflict" as const,
        message: "Product already exists in cart with another inventory item",
      };
    }

    const quantityDelta = item.quantity - existingQuantity;

    if (quantityDelta > 0) {
      await adjustInventory(item.inventoryId, quantityDelta, "Out");
    }

    try {
      if (item.quantity === 0) {
        await redis.hdel(cartKey(cartSessionId), item.productId);
      } else {
        await redis.hset(
          cartKey(cartSessionId),
          item.productId,
          JSON.stringify({
            inventoryId: item.inventoryId,
            quantity: item.quantity,
          }),
        );
      }

      await redis.expire(sessionKey(cartSessionId), CART_TTL);
      await redis.persist(cartKey(cartSessionId));
    } catch (error) {
      if (quantityDelta > 0) {
        await adjustInventory(item.inventoryId, quantityDelta, "In").catch(
          () => {},
        );
      }

      throw error;
    }

    if (quantityDelta < 0) {
      try {
        await adjustInventory(item.inventoryId, Math.abs(quantityDelta), "In");
      } catch (error) {
        if (parsedExistingItem) {
          await redis.hset(
            cartKey(cartSessionId),
            item.productId,
            JSON.stringify(parsedExistingItem),
          );
        }

        throw error;
      }
    }

    return {
      status: "updated" as const,
      message:
        item.quantity === 0 ? "Item removed from cart" : "Item added to cart",
    };
  } finally {
    const currentToken = await redis.get(lockKey).catch(() => null);
    if (currentToken === lockToken) {
      await redis.del(lockKey).catch(() => {});
    }
  }
};

export const updateCartItemQuantity = async (
  cartSessionId: string,
  productId: string,
  quantity: number,
) => {
  const sessionExists = await redis.exists(sessionKey(cartSessionId));
  if (!sessionExists) {
    return { status: "not_found" as const };
  }

  const existing = await redis.hget(cartKey(cartSessionId), productId);
  if (!existing) {
    return { status: "not_found" as const };
  }

  const { inventoryId } = parseCartItem(existing);
  return addCartItem(cartSessionId, { productId, inventoryId, quantity });
};

export const removeCartItem = async (
  cartSessionId: string,
  productId: string,
) => {
  return updateCartItemQuantity(cartSessionId, productId, 0);
};

export const getCartItems = async (cartSessionId?: string | null) => {
  if (!cartSessionId) {
    return [];
  }

  const session = await redis.exists(sessionKey(cartSessionId));
  if (!session) {
    await clearCart(cartSessionId);
    return [];
  }

  const items = await redis.hgetall(cartKey(cartSessionId));

  return Object.entries(items).map(([productId, value]) => {
    const { quantity, inventoryId } = parseCartItem(value);

    return {
      productId,
      quantity,
      inventoryId,
    };
  });
};

export const clearCart = async (
  id: string,
  options: ClearCartOptions = {},
) => {
  const releaseInventory = options.releaseInventory ?? true;
  const txResult = await redis
    .multi()
    .hgetall(cartKey(id))
    .del(cartKey(id))
    .del(sessionKey(id))
    .exec();

  const data = (txResult?.[0]?.[1] as Record<string, string> | null) ?? {};
  if (Object.keys(data).length === 0) {
    return false;
  }

  if (releaseInventory) {
    const inventoryQuantities = new Map<string, number>();

    Object.values(data).forEach((item) => {
      const { quantity, inventoryId } = parseCartItem(item);

      if (quantity <= 0) {
        return;
      }

      inventoryQuantities.set(
        inventoryId,
        (inventoryQuantities.get(inventoryId) || 0) + quantity,
      );
    });

    await Promise.all(
      Array.from(inventoryQuantities).map(([inventoryId, quantity]) =>
        adjustInventory(inventoryId, quantity, "In"),
      ),
    );
  }

  return true;
};

export const handleClearCartEvent = async ({
  eventId,
  cartSessionId,
  finalized = true,
}: {
  eventId: string;
  cartSessionId: string;
  finalized?: boolean;
}) => {
  const dedupeKey = `cart:event:${eventId}`;
  const acquired = await redis.set(
    dedupeKey,
    "1",
    "EX",
    EVENT_DEDUPE_TTL_SECONDS,
    "NX",
  );
  if (!acquired) {
    return;
  }

  try {
    await clearCart(cartSessionId, { releaseInventory: !finalized });
  } catch (error) {
    await redis.del(dedupeKey);
    throw error;
  }
};
