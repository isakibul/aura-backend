"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const auth_1 = require("../lib/auth");
const schemas_1 = require("../schemas");
const email_service_1 = require("../services/email.service");
const getEmails = async (req, res, next) => {
    try {
        const user = await (0, auth_1.getAuthenticatedUser)(req);
        if (!user) {
            return res.status(401).json({ message: "Unauthorized" });
        }
        if (!(0, auth_1.isAdmin)(user)) {
            return res.status(403).json({ message: "Forbidden" });
        }
        const parsedQuery = schemas_1.EmailQuerySchema.safeParse(req.query);
        if (!parsedQuery.success) {
            return res.status(400).json({ errors: parsedQuery.error.message });
        }
        const { emails, meta } = await (0, email_service_1.listEmails)(parsedQuery.data);
        res.status(200).json({
            data: emails,
            meta,
        });
    }
    catch (error) {
        next(error);
    }
};
exports.default = getEmails;
//# sourceMappingURL=getEmails.js.map