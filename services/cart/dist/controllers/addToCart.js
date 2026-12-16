"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const inventory_client_1 = require("../clients/inventory.client");
const schemas_1 = require("../schemas");
const services_1 = require("../services");
const addToCart = async (req, res, next) => {
    try {
        const parsedBody = schemas_1.CartItemSchema.safeParse(req.body);
        if (!parsedBody.success) {
            return res.status(400).json({ errors: parsedBody.error.message });
        }
        const requestedSessionId = req.headers["x-cart-session-id"] || null;
        const { cartSessionId, created } = await (0, services_1.ensureCartSession)(requestedSessionId);
        if (created) {
            res.setHeader("x-cart-session-id", cartSessionId);
        }
        const result = await (0, services_1.addCartItem)(cartSessionId, parsedBody.data);
        if (result.status === "conflict") {
            return res.status(409).json({
                message: result.message,
            });
        }
        return res.status(200).json({
            message: result.message,
            cartSessionId,
        });
    }
    catch (error) {
        if ((0, inventory_client_1.isInventoryClientError)(error)) {
            return res.status(error.response?.status || 500).json({
                message: error.response?.data?.message ||
                    error.response?.data?.error ||
                    "Failed to update cart inventory",
            });
        }
        next(error);
    }
};
exports.default = addToCart;
//# sourceMappingURL=addToCart.js.map