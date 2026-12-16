"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const serialize_1 = require("../lib/serialize");
const schemas_1 = require("../schemas");
const services_1 = require("../services");
const getProducts = async (req, res, next) => {
    try {
        const parsedQuery = schemas_1.ProductQuerySchema.safeParse(req.query);
        if (!parsedQuery.success) {
            return res.status(400).json({ errors: parsedQuery.error.message });
        }
        const { products, meta } = await (0, services_1.listProducts)(parsedQuery.data);
        res.json({
            data: products.map(serialize_1.serializeProduct),
            meta,
        });
    }
    catch (err) {
        next(err);
    }
};
exports.default = getProducts;
//# sourceMappingURL=getProducts.js.map