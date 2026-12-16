"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const schemas_1 = require("../schemas");
const auth_1 = require("../lib/auth");
const email_service_1 = require("../services/email.service");
const sendEmail = async (req, res, next) => {
    try {
        const user = await (0, auth_1.getAuthenticatedUser)(req);
        if (!user) {
            return res.status(401).json({ message: "Unauthorized" });
        }
        if (!(0, auth_1.isAdmin)(user)) {
            return res.status(403).json({ message: "Forbidden" });
        }
        /**
         * Validate the request body
         */
        const parsedBody = schemas_1.EmailCreateSchema.safeParse(req.body);
        if (!parsedBody.success) {
            return res.status(400).json({
                error: parsedBody.error.message,
            });
        }
        const result = await (0, email_service_1.sendEmailMessage)({
            ...parsedBody.data,
            senderOverrideAllowed: (0, auth_1.isAdmin)(user),
        });
        return res.status(200).json({
            message: "Email sent successfully",
            messageId: result.messageId,
        });
    }
    catch (error) {
        next(error);
    }
};
exports.default = sendEmail;
//# sourceMappingURL=sendEmail.js.map