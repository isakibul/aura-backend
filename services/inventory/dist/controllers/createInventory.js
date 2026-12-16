"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const auth_1 = require("../lib/auth");
const schemas_1 = require("../schemas");
const services_1 = require("../services");
const createInventory = async (req, res, next) => {
    try {
        const user = await (0, auth_1.getAuthenticatedUser)(req);
        const trustedService = (0, auth_1.getTrustedInternalService)(req);
        const isTrustedProductService = trustedService === "product";
        if (!user && !isTrustedProductService) {
            return res.status(401).json({ message: "Unauthorized" });
        }
        if (user && !(0, auth_1.isAdmin)(user)) {
            return res.status(403).json({ message: "Forbidden" });
        }
        /**
         * Validate request body
         */
        const parsedBody = schemas_1.InventoryCreateDTOSchema.safeParse(req.body);
        if (!parsedBody.success) {
            return res.status(400).json({ error: parsedBody.error.message });
        }
        const result = await (0, services_1.createInventoryRecord)(parsedBody.data);
        if (result.status === "conflict") {
            return res.status(409).json({ message: result.message });
        }
        return res
            .status(result.status === "created" ? 201 : 200)
            .json(result.inventory);
    }
    catch (error) {
        next(error);
    }
};
exports.default = createInventory;
//# sourceMappingURL=createInventory.js.map