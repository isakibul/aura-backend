"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.isInventoryClientError = exports.updateInventory = void 0;
const config_1 = require("../config");
const axios_1 = __importDefault(require("axios"));
const updateInventory = async (inventoryId, quantity, actionType) => {
    await axios_1.default.put(`${config_1.INVENTORY_SERVICE_URL}/inventories/${inventoryId}`, {
        quantity,
        actionType,
    }, {
        timeout: 5000,
        headers: {
            "x-internal-gateway-secret": config_1.INTERNAL_GATEWAY_SECRET,
            "x-internal-service": "cart",
        },
    });
};
exports.updateInventory = updateInventory;
exports.isInventoryClientError = axios_1.default.isAxiosError;
//# sourceMappingURL=inventory.client.js.map