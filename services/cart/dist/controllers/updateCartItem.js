"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const inventory_client_1 = require("../clients/inventory.client");
const schemas_1 = require("../schemas");
const services_1 = require("../services");
const updateCartItem = async (req, res, next) => {
    try {
        const cartSessionId = req.headers["x-cart-session-id"];
        if (!cartSessionId) {
            return res.status(400).json({ message: "Cart session ID is required" });
        }
        const parsedBody = schemas_1.CartItemUpdateSchema.safeParse(req.body);
        if (!parsedBody.success) {
            return res.status(400).json({ error: parsedBody.error.message });
        }
        const result = await (0, services_1.updateCartItemQuantity)(cartSessionId, String(req.params.productId), parsedBody.data.quantity);
        if (result.status === "not_found") {
            return res.status(404).json({ message: "Cart item not found" });
        }
        if (result.status === "conflict") {
            return res.status(409).json({ message: result.message });
        }
        return res.status(200).json({ message: result.message });
    }
    catch (error) {
        if ((0, inventory_client_1.isInventoryClientError)(error)) {
            return res.status(error.response?.status || 502).json({
                message: error.response?.data?.message ||
                    "Failed to update inventory",
            });
        }
        next(error);
    }
};
exports.default = updateCartItem;
//# sourceMappingURL=updateCartItem.js.map