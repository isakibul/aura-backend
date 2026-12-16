"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const services_1 = require("../services");
const getInventoryById = async (req, res, next) => {
    try {
        const { id } = req.params;
        const inventory = await (0, services_1.getInventoryQuantity)(id);
        if (!inventory) {
            return res.status(404).json({ message: "Inventory not found" });
        }
        return res.status(200).json(inventory);
    }
    catch (err) {
        next(err);
    }
};
exports.default = getInventoryById;
//# sourceMappingURL=getInventoryById.js.map