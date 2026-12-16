"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.serializeProduct = void 0;
const serializeProduct = (product) => ({
    ...product,
    price: Number(product.price),
});
exports.serializeProduct = serializeProduct;
//# sourceMappingURL=serialize.js.map