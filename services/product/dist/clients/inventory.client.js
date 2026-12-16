"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.getInventoryQuantity = exports.createInventoryForProduct = void 0;
const config_1 = require("../config");
const schemas_1 = require("../schemas");
const axios_1 = __importDefault(require("axios"));
const createInventoryForProduct = async ({ productId, sku, }) => {
    const { data } = await axios_1.default.post(`${config_1.INVENTORY_URL}/inventories`, {
        productId,
        sku,
    }, {
        timeout: 5000,
        headers: {
            "x-internal-gateway-secret": config_1.INTERNAL_GATEWAY_SECRET,
            "x-internal-service": "product",
        },
    });
    return schemas_1.InventoryCreateResponseSchema.parse(data);
};
exports.createInventoryForProduct = createInventoryForProduct;
const getInventoryQuantity = async (inventoryId) => {
    const { data } = await axios_1.default.get(`${config_1.INVENTORY_URL}/inventories/${inventoryId}`, {
        timeout: 5000,
        headers: {
            "x-internal-gateway-secret": config_1.INTERNAL_GATEWAY_SECRET,
        },
    });
    return schemas_1.InventoryDetailsSchema.parse(data);
};
exports.getInventoryQuantity = getInventoryQuantity;
//# sourceMappingURL=inventory.client.js.map