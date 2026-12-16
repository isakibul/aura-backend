"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const auth_1 = require("../lib/auth");
const schemas_1 = require("../schemas");
const services_1 = require("../services");
const updateUser = async (req, res, next) => {
    try {
        const authUser = await (0, auth_1.getAuthenticatedUser)(req);
        if (!authUser) {
            return res.status(401).json({ message: "Unauthorized" });
        }
        const parsedBody = schemas_1.UserUpdateSchema.safeParse(req.body);
        if (!parsedBody.success) {
            return res.status(400).json({ message: parsedBody.error.message });
        }
        const { id } = req.params;
        const result = await (0, services_1.updateUserRecord)(id, parsedBody.data, authUser);
        if (result.status === "not_found") {
            return res.status(404).json({ message: "User not found" });
        }
        if (result.status === "forbidden") {
            return res.status(403).json({ message: "Forbidden" });
        }
        if (result.status === "conflict") {
            return res.status(409).json({ message: result.message });
        }
        return res.status(200).json(result.user);
    }
    catch (error) {
        next(error);
    }
};
exports.default = updateUser;
//# sourceMappingURL=updateUser.js.map