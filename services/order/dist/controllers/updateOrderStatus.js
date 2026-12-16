"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const auth_1 = require("../lib/auth");
const schemas_1 = require("../schemas");
const services_1 = require("../services");
const updateOrderStatus = async (req, res, next) => {
    try {
        const user = await (0, auth_1.getAuthenticatedUser)(req);
        if (!user) {
            return res.status(401).json({ message: "Unauthorized" });
        }
        const parsedBody = schemas_1.OrderStatusUpdateSchema.safeParse(req.body);
        if (!parsedBody.success) {
            return res.status(400).json({ error: parsedBody.error.message });
        }
        const result = await (0, services_1.updateOrderStatusById)(String(req.params.id), parsedBody.data.status, user);
        if (result.status === "forbidden") {
            return res.status(403).json({ message: "Forbidden" });
        }
        if (result.status === "not_found") {
            return res.status(404).json({ message: "Order not found" });
        }
        return res.status(200).json(result.order);
    }
    catch (error) {
        next(error);
    }
};
exports.default = updateOrderStatus;
//# sourceMappingURL=updateOrderStatus.js.map