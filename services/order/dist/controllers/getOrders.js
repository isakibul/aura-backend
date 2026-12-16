"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const auth_1 = require("../lib/auth");
const schemas_1 = require("../schemas");
const services_1 = require("../services");
const getOrders = async (req, res, next) => {
    try {
        const user = await (0, auth_1.getAuthenticatedUser)(req);
        if (!user) {
            return res.status(401).json({ message: "Unauthorized" });
        }
        const parsedQuery = schemas_1.OrderQuerySchema.safeParse(req.query);
        if (!parsedQuery.success) {
            return res.status(400).json({ errors: parsedQuery.error.message });
        }
        const { orders, meta } = await (0, services_1.listOrders)({
            user,
            ...parsedQuery.data,
        });
        res.status(200).json({
            data: orders,
            meta,
        });
    }
    catch (error) {
        next(error);
    }
};
exports.default = getOrders;
//# sourceMappingURL=getOrders.js.map