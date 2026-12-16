"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const services_1 = require("../services");
const clearCart = async (req, res, next) => {
    try {
        const cartSessionId = req.headers["x-cart-session-id"] || null;
        if (!cartSessionId) {
            return res.status(200).json({ message: "Cart is empty" });
        }
        const finalized = req.headers["x-cart-finalized"] === "true";
        const cleared = await (0, services_1.clearCart)(cartSessionId, {
            releaseInventory: !finalized,
        });
        if (!cleared) {
            return res.status(200).json({ message: "Cart is empty" });
        }
        res.clearCookie("x-cart-session-id");
        res.status(200).json({ message: "Cart cleared" });
    }
    catch (error) {
        next(error);
    }
};
exports.default = clearCart;
//# sourceMappingURL=clearCart.js.map