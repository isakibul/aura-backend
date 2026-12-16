"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.getProductDetails = void 0;
const config_1 = require("../config");
const schemas_1 = require("../schemas");
const axios_1 = __importDefault(require("axios"));
const getProductDetails = async (productId) => {
    const { data } = await axios_1.default.get(`${config_1.PRODUCT_SERVICE}/products/${productId}`, {
        timeout: 5000,
        headers: {
            "x-internal-gateway-secret": config_1.INTERNAL_GATEWAY_SECRET,
        },
    });
    return schemas_1.ProductDetailsSchema.parse(data);
};
exports.getProductDetails = getProductDetails;
//# sourceMappingURL=product.client.js.map