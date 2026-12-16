"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.closeMailer = exports.verifyMailer = exports.transporter = void 0;
const config_1 = require("../config");
const nodemailer_1 = __importDefault(require("nodemailer"));
exports.transporter = nodemailer_1.default.createTransport({
    host: config_1.SMTP_HOST,
    port: config_1.SMTP_PORT,
    secure: config_1.SMTP_SECURE,
    connectionTimeout: 10000,
    greetingTimeout: 10000,
    socketTimeout: 15000,
    ...(config_1.SMTP_USER && config_1.SMTP_PASS
        ? {
            auth: {
                user: config_1.SMTP_USER,
                pass: config_1.SMTP_PASS,
            },
        }
        : {}),
});
const verifyMailer = async () => {
    await exports.transporter.verify();
};
exports.verifyMailer = verifyMailer;
const closeMailer = () => {
    exports.transporter.close();
};
exports.closeMailer = closeMailer;
//# sourceMappingURL=mailer.js.map