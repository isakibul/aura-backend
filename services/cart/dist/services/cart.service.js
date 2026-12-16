"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.clearCart = exports.getCartItems = exports.removeCartItem = exports.updateCartItemQuantity = exports.addCartItem = exports.ensureCartSession = void 0;
const inventory_client_1 = require("../clients/inventory.client");
const config_1 = require("../config");
const redis_1 = __importDefault(require("../lib/redis"));
const uuid_1 = require("uuid");
const sessionKey = (id) => `sessions:${id}`;
const cartKey = (id) => `cart:${id}`;
const parseCartItem = (value) => {
    return JSON.parse(value);
};
const ensureCartSession = async (requestedSessionId) => {
    if (requestedSessionId) {
        const exists = await redis_1.default.exists(sessionKey(requestedSessionId));
        if (exists) {
            return { cartSessionId: requestedSessionId, created: false };
        }
    }
    const cartSessionId = (0, uuid_1.v4)();
    await redis_1.default.setex(sessionKey(cartSessionId), config_1.CART_TTL, cartSessionId);
    return { cartSessionId, created: true };
};
exports.ensureCartSession = ensureCartSession;
const addCartItem = async (cartSessionId, item) => {
    const existingItem = await redis_1.default.hget(cartKey(cartSessionId), item.productId);
    const parsedExistingItem = existingItem ? parseCartItem(existingItem) : null;
    const existingQuantity = parsedExistingItem?.quantity || 0;
    if (parsedExistingItem && parsedExistingItem.inventoryId !== item.inventoryId) {
        return {
            status: "conflict",
            message: "Product already exists in cart with another inventory item",
        };
    }
    const quantityDelta = item.quantity - existingQuantity;
    if (quantityDelta > 0) {
        await (0, inventory_client_1.updateInventory)(item.inventoryId, quantityDelta, "Out");
    }
    try {
        if (item.quantity === 0) {
            await redis_1.default.hdel(cartKey(cartSessionId), item.productId);
        }
        else {
            await redis_1.default.hset(cartKey(cartSessionId), item.productId, JSON.stringify({
                inventoryId: item.inventoryId,
                quantity: item.quantity,
            }));
        }
        await redis_1.default.expire(sessionKey(cartSessionId), config_1.CART_TTL);
        await redis_1.default.persist(cartKey(cartSessionId));
    }
    catch (error) {
        if (quantityDelta > 0) {
            await (0, inventory_client_1.updateInventory)(item.inventoryId, quantityDelta, "In");
        }
        throw error;
    }
    if (quantityDelta < 0) {
        try {
            await (0, inventory_client_1.updateInventory)(item.inventoryId, Math.abs(quantityDelta), "In");
        }
        catch (error) {
            if (parsedExistingItem) {
                await redis_1.default.hset(cartKey(cartSessionId), item.productId, JSON.stringify(parsedExistingItem));
            }
            throw error;
        }
    }
    return {
        status: "updated",
        message: item.quantity === 0 ? "Item removed from cart" : "Item added to cart",
    };
};
exports.addCartItem = addCartItem;
const updateCartItemQuantity = async (cartSessionId, productId, quantity) => {
    const sessionExists = await redis_1.default.exists(sessionKey(cartSessionId));
    if (!sessionExists) {
        return { status: "not_found" };
    }
    const existing = await redis_1.default.hget(cartKey(cartSessionId), productId);
    if (!existing) {
        return { status: "not_found" };
    }
    const { inventoryId } = parseCartItem(existing);
    return (0, exports.addCartItem)(cartSessionId, { productId, inventoryId, quantity });
};
exports.updateCartItemQuantity = updateCartItemQuantity;
const removeCartItem = async (cartSessionId, productId) => {
    return (0, exports.updateCartItemQuantity)(cartSessionId, productId, 0);
};
exports.removeCartItem = removeCartItem;
const getCartItems = async (cartSessionId) => {
    if (!cartSessionId) {
        return [];
    }
    const session = await redis_1.default.exists(sessionKey(cartSessionId));
    if (!session) {
        await (0, exports.clearCart)(cartSessionId);
        return [];
    }
    const items = await redis_1.default.hgetall(cartKey(cartSessionId));
    return Object.entries(items).map(([productId, value]) => {
        const { quantity, inventoryId } = parseCartItem(value);
        return {
            productId,
            quantity,
            inventoryId,
        };
    });
};
exports.getCartItems = getCartItems;
const clearCart = async (id, options = {}) => {
    const releaseInventory = options.releaseInventory ?? true;
    const data = await redis_1.default.hgetall(cartKey(id));
    if (Object.keys(data).length === 0) {
        await redis_1.default.del(sessionKey(id));
        return false;
    }
    if (releaseInventory) {
        const inventoryQuantities = new Map();
        Object.values(data).forEach((item) => {
            const { quantity, inventoryId } = parseCartItem(item);
            if (quantity <= 0) {
                return;
            }
            inventoryQuantities.set(inventoryId, (inventoryQuantities.get(inventoryId) || 0) + quantity);
        });
        await Promise.all(Array.from(inventoryQuantities).map(([inventoryId, quantity]) => (0, inventory_client_1.updateInventory)(inventoryId, quantity, "In")));
    }
    await redis_1.default.del(cartKey(id));
    await redis_1.default.del(sessionKey(id));
    return true;
};
exports.clearCart = clearCart;
//# sourceMappingURL=cart.service.js.map