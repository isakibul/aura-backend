"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const inventory_client_1 = require("../clients/inventory.client");
const services_1 = require("../services");
const removeCartItem = async (req, res, next) => {
    try {
        const cartSessionId = req.headers["x-cart-session-id"];
        if (!cartSessionId) {
            return res.status(400).json({ message: "Cart session ID is required" });
        }
        const result = await (0, services_1.removeCartItem)(cartSessionId, String(req.params.productId));
        if (result.status === "not_found") {
            return res.status(404).json({ message: "Cart item not found" });
        }
        if (result.status === "conflict") {
            return res.status(409).json({ message: result.message });
        }
        return res.status(200).json({ message: "Item removed from cart" });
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
exports.default = removeCartItem;
//# sourceMappingURL=removeCartItem.js.map