"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.checkoutCart = exports.publishCheckoutSideEffects = void 0;
const cart_client_1 = require("../clients/cart.client");
const product_client_1 = require("../clients/product.client");
const prisma_1 = require("../lib/prisma");
const queue_1 = __importStar(require("../lib/queue"));
const findOrderByCartSession = (cartSessionId) => {
    return prisma_1.prisma.order.findUnique({
        where: {
            cartSessionId,
        },
        include: {
            orderItems: true,
        },
    });
};
const publishCheckoutSideEffects = async ({ orderId, cartSessionId, recipient, grandTotal, }) => {
    await Promise.all([
        (0, queue_1.default)(queue_1.ORDER_ROUTING_KEYS.SEND_EMAIL, {
            eventId: `${orderId}:email`,
            orderId,
            recipient,
            subject: "Order Confirmation",
            body: `Thank you for your order. Your order id is ${orderId}. Your order total is $${String(grandTotal)}`,
            source: "Checkout",
        }),
        (0, queue_1.default)(queue_1.ORDER_ROUTING_KEYS.CLEAR_CART, {
            eventId: `${orderId}:clear-cart`,
            orderId,
            cartSessionId,
            finalized: true,
        }),
    ]);
};
exports.publishCheckoutSideEffects = publishCheckoutSideEffects;
const returnExistingOrder = async (cartSessionId, user) => {
    const existingOrder = await findOrderByCartSession(cartSessionId);
    if (!existingOrder) {
        return null;
    }
    if (existingOrder.userId !== user.id) {
        return { status: "forbidden" };
    }
    await (0, exports.publishCheckoutSideEffects)({
        orderId: existingOrder.id,
        cartSessionId,
        recipient: existingOrder.userEmail,
        grandTotal: existingOrder.grandTotal,
    });
    return {
        status: "exists",
        order: existingOrder,
    };
};
const checkoutCart = async (cartSessionId, user, shipping) => {
    const existingOrder = await returnExistingOrder(cartSessionId, user);
    if (existingOrder) {
        return existingOrder;
    }
    const cartItems = await (0, cart_client_1.getCartItems)(cartSessionId);
    if (cartItems.length === 0) {
        return { status: "empty_cart" };
    }
    const productDetails = await Promise.all(cartItems.map(async (item) => {
        const product = await (0, product_client_1.getProductDetails)(item.productId);
        return {
            productId: product.id,
            productName: product.name,
            sku: product.sku,
            price: product.price,
            quantity: item.quantity,
            total: product.price * item.quantity,
        };
    }));
    const subtotal = productDetails.reduce((acc, item) => acc + item.total, 0);
    const tax = 0;
    const grandTotal = subtotal + tax;
    try {
        const order = await prisma_1.prisma.order.create({
            data: {
                cartSessionId,
                userId: user.id,
                userName: user.name,
                userEmail: user.email,
                ...(shipping?.shippingName ? { shippingName: shipping.shippingName } : {}),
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
                    create: productDetails.map((item) => ({
                        ...item,
                    })),
                },
            },
            include: {
                orderItems: true,
            },
        });
        await (0, exports.publishCheckoutSideEffects)({
            orderId: order.id,
            cartSessionId,
            recipient: user.email,
            grandTotal,
        });
        return {
            status: "created",
            order,
        };
    }
    catch (error) {
        if (typeof error === "object" && error && "code" in error) {
            const code = error.code;
            if (code === "P2002") {
                const existingAfterRace = await returnExistingOrder(cartSessionId, user);
                if (existingAfterRace) {
                    return existingAfterRace;
                }
            }
        }
        throw error;
    }
};
exports.checkoutCart = checkoutCart;
//# sourceMappingURL=checkout.service.js.map