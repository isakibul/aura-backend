"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const auth_1 = require("../lib/auth");
const schemas_1 = require("../schemas");
const services_1 = require("../services");
const createMyUser = async (req, res, next) => {
    try {
        const authUser = await (0, auth_1.getAuthenticatedUser)(req);
        if (!authUser) {
            return res.status(401).json({ message: "Unauthorized" });
        }
        const parsedBody = schemas_1.UserProfileCreateSchema.safeParse(req.body);
        if (!parsedBody.success) {
            return res.status(400).json({ message: parsedBody.error.message });
        }
        const result = await (0, services_1.createUserProfileForAuthenticatedUser)(parsedBody.data, authUser);
        if (result.status === "conflict") {
            return res.status(409).json({ message: result.message });
        }
        return res.status(result.status === "created" ? 201 : 200).json(result.user);
    }
    catch (error) {
        next(error);
    }
};
exports.default = createMyUser;
//# sourceMappingURL=createMyUser.js.map