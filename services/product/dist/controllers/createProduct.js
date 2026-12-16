"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const auth_1 = require("../lib/auth");
const serialize_1 = require("../lib/serialize");
const schemas_1 = require("../schemas");
const services_1 = require("../services");
const createProduct = async (req, res, next) => {
    try {
        const user = await (0, auth_1.getAuthenticatedUser)(req);
        if (!user) {
            return res.status(401).json({ message: "Unauthorized" });
        }
        if (!(0, auth_1.isAdmin)(user)) {
            return res.status(403).json({ message: "Forbidden" });
        }
        /**
         * Validate request body
         */
        const parsedBody = schemas_1.ProductCreateDTOSchema.safeParse(req.body);
        if (!parsedBody.success) {
            return res.status(400).json({
                message: "Invalid request body",
                errors: parsedBody.error.message,
            });
        }
        const result = await (0, services_1.createProductRecord)(parsedBody.data);
        if (result.status === "conflict") {
            return res.status(409).json({ message: result.message });
        }
        res.status(201).json((0, serialize_1.serializeProduct)(result.product));
    }
    catch (err) {
        next(err);
    }
};
exports.default = createProduct;
//# sourceMappingURL=createProduct.js.map