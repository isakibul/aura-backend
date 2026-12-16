"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const auth_1 = require("../lib/auth");
const services_1 = require("../services");
const deleteProduct = async (req, res, next) => {
    try {
        const user = await (0, auth_1.getAuthenticatedUser)(req);
        if (!user) {
            return res.status(401).json({ message: "Unauthorized" });
        }
        const result = await (0, services_1.deleteProductRecord)(String(req.params.id), user);
        if (result.status === "forbidden") {
            return res.status(403).json({ message: "Forbidden" });
        }
        if (result.status === "not_found") {
            return res.status(404).json({ message: "Product not found" });
        }
        return res.status(200).json({ message: "Product deleted" });
    }
    catch (error) {
        next(error);
    }
};
exports.default = deleteProduct;
//# sourceMappingURL=deleteProduct.js.map