"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const auth_1 = require("../lib/auth");
const services_1 = require("../services");
const cancelOrder = async (req, res, next) => {
    try {
        const user = await (0, auth_1.getAuthenticatedUser)(req);
        if (!user) {
            return res.status(401).json({ message: "Unauthorized" });
        }
        const result = await (0, services_1.cancelOrderById)(String(req.params.id), user);
        if (result.status === "not_found") {
            return res.status(404).json({ message: "Order not found" });
        }
        if (result.status === "forbidden") {
            return res.status(403).json({ message: "Forbidden" });
        }
        if (result.status === "invalid_state") {
            return res.status(400).json({ message: result.message });
        }
        return res.status(200).json(result.order);
    }
    catch (error) {
        next(error);
    }
};
exports.default = cancelOrder;
//# sourceMappingURL=cancelOrder.js.map