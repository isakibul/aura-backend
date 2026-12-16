"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const auth_1 = require("../lib/auth");
const schemas_1 = require("../schemas");
const services_1 = require("../services");
const getUserById = async (req, res, next) => {
    try {
        const authUser = await (0, auth_1.getAuthenticatedUser)(req);
        if (!authUser) {
            return res.status(401).json({ message: "Unauthorized" });
        }
        const { id } = req.params;
        const parsedQuery = schemas_1.UserLookupQuerySchema.safeParse(req.query);
        if (!parsedQuery.success) {
            return res.status(400).json({ message: parsedQuery.error.message });
        }
        const field = parsedQuery.data.filed || parsedQuery.data.field;
        const userId = Array.isArray(id) ? id[0] : id;
        const result = await (0, services_1.getAuthorizedUser)({
            id: userId,
            field,
            authUser,
        });
        if (result.status === "not_found") {
            return res.status(404).json({ message: "User not found" });
        }
        if (result.status === "forbidden") {
            return res.status(403).json({ message: "Forbidden" });
        }
        return res.json(result.user);
    }
    catch (error) {
        next(error);
    }
};
exports.default = getUserById;
//# sourceMappingURL=getUserById.js.map