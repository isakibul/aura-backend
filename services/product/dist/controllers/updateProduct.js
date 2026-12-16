"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const auth_1 = require("../lib/auth");
const serialize_1 = require("../lib/serialize");
const schemas_1 = require("../schemas");
const services_1 = require("../services");
const updateProduct = async (req, res, next) => {
    try {
        const user = await (0, auth_1.getAuthenticatedUser)(req);
        if (!user) {
            return res.status(401).json({ message: "Unauthorized" });
        }
        if (!(0, auth_1.isAdmin)(user)) {
            return res.status(403).json({ message: "Forbidden" });
        }
        /**
         * Verify if the request body is valid
         */
        const parsedBody = schemas_1.ProductUpdateDTOSchema.safeParse(req.body);
        if (!parsedBody.success) {
            return res.status(400).json({ errors: parsedBody.error.message });
        }
        const { id } = req.params;
        const result = await (0, services_1.updateProductRecord)(id, parsedBody.data);
        if (result.status === "not_found") {
            return res.status(404).json({ message: "Product not found" });
        }
        res.status(200).json({ data: (0, serialize_1.serializeProduct)(result.product) });
    }
    catch (error) {
        next(error);
    }
};
exports.default = updateProduct;
//# sourceMappingURL=updateProduct.js.map