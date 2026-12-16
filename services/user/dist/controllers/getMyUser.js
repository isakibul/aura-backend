"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const auth_1 = require("../lib/auth");
const services_1 = require("../services");
const getMyUser = async (req, res, next) => {
    try {
        const authUser = await (0, auth_1.getAuthenticatedUser)(req);
        if (!authUser) {
            return res.status(401).json({ message: "Unauthorized" });
        }
        const result = await (0, services_1.getUserProfileForAuthenticatedUser)(authUser);
        if (result.status === "not_found") {
            return res.status(404).json({ message: "User not found" });
        }
        return res.status(200).json(result.user);
    }
    catch (error) {
        next(error);
    }
};
exports.default = getMyUser;
//# sourceMappingURL=getMyUser.js.map