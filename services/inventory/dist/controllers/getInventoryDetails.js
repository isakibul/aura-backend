"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const schemas_1 = require("../schemas");
const services_1 = require("../services");
const getInventoryDetails = async (req, res, next) => {
    try {
        const { id } = req.params;
        const parsedQuery = schemas_1.InventoryDetailsQuerySchema.safeParse(req.query);
        if (!parsedQuery.success) {
            return res.status(400).json({ error: parsedQuery.error.message });
        }
        const inventory = await (0, services_1.getInventoryWithHistory)(id, parsedQuery.data.historyLimit);
        if (!inventory) {
            return res.status(404).json({ message: "Inventory not found" });
        }
        return res.status(200).json(inventory);
    }
    catch (err) {
        next(err);
    }
};
exports.default = getInventoryDetails;
//# sourceMappingURL=getInventoryDetails.js.map