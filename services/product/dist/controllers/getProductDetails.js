"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const serialize_1 = require("../lib/serialize");
const services_1 = require("../services");
const getProductDetails = async (req, res, next) => {
    try {
        const { id } = req.params;
        const result = await (0, services_1.getProductDetailsRecord)(id);
        if (result.status === "not_found") {
            return res.status(404).json({ message: "Product not found" });
        }
        return res.status(200).json({
            ...(0, serialize_1.serializeProduct)(result.product),
            stock: result.stock,
            stockStatus: result.stockStatus,
        });
    }
    catch (err) {
        next(err);
    }
};
exports.default = getProductDetails;
//# sourceMappingURL=getProductDetails.js.map