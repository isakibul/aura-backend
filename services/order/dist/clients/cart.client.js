"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.getCartItems = void 0;
const config_1 = require("../config");
const schemas_1 = require("../schemas");
const axios_1 = __importDefault(require("axios"));
const zod_1 = require("zod");
const getCartItems = async (cartSessionId) => {
    const { data: cartData } = await axios_1.default.get(`${config_1.CART_SERVICE}/cart/me`, {
        timeout: 5000,
        headers: {
            "x-cart-session-id": cartSessionId,
            "x-internal-gateway-secret": config_1.INTERNAL_GATEWAY_SECRET,
        },
    });
    return zod_1.z.array(schemas_1.CartItemSchema).parse(cartData.data);
};
exports.getCartItems = getCartItems;
//# sourceMappingURL=cart.client.js.map