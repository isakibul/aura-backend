"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const auth_1 = require("../lib/auth");
const schemas_1 = require("../schemas");
const services_1 = require("../services");
const updateInventory = async (req, res, next) => {
    try {
        const user = await (0, auth_1.getAuthenticatedUser)(req);
        const trustedService = (0, auth_1.getTrustedInternalService)(req);
        const isTrustedCartService = trustedService === "cart";
        if (!user && !isTrustedCartService) {
            return res.status(401).json({ message: "Unauthorized" });
        }
        if (user && !(0, auth_1.isAdmin)(user)) {
            return res.status(403).json({ message: "Forbidden" });
        }
        /**
         * update the inventory
         */
        const parsedBody = schemas_1.InventoryUpdateDTOSchema.safeParse(req.body);
        if (!parsedBody.success) {
            return res.status(400).json(parsedBody.error.format());
        }
        const { id } = req.params;
        const result = await (0, services_1.updateInventoryQuantity)(id, parsedBody.data);
        if (result.status === "not_found") {
            return res.status(404).json({ message: "Inventory not found" });
        }
        if (result.status === "insufficient") {
            return res.status(400).json({
                message: "Insufficient inventory",
            });
        }
        return res.status(200).json(result.inventory);
    }
    catch (error) {
        next(error);
    }
};
exports.default = updateInventory;
//# sourceMappingURL=updateInventory.js.map