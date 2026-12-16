"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const services_1 = require("../services");
const getMyCart = async (req, res, next) => {
    try {
        const cartSessionId = req.headers["x-cart-session-id"] || null;
        if (!cartSessionId) {
            return res.status(200).json({ data: [] });
        }
        const items = await (0, services_1.getCartItems)(cartSessionId);
        return res.status(200).json({ data: items });
    }
    catch (error) {
        next(error);
    }
};
exports.default = getMyCart;
//# sourceMappingURL=getMyCart.js.map