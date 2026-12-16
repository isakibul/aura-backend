"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.listEmails = exports.sendEmailFromEvent = exports.sendEmailMessage = void 0;
const config_1 = require("../config");
const prisma_1 = require("../lib/prisma");
const redis_1 = __importDefault(require("../lib/redis"));
const mailer_1 = require("../lib/mailer");
const SENT_EVENT_TTL_SECONDS = 60 * 60 * 24 * 30;
const EVENT_LOCK_TTL_SECONDS = 300;
const persistEmail = async (input, sender, info) => {
    await prisma_1.prisma.email.create({
        data: {
            sender,
            recipient: input.recipient,
            subject: input.subject,
            body: input.body,
            source: input.source,
            messageId: info.messageId,
            response: info.response,
            acceptedCount: info.accepted.length,
        },
    });
};
const sendEmailMessage = async ({ senderOverrideAllowed = false, ...input }) => {
    const from = input.sender && senderOverrideAllowed ? input.sender : config_1.DEFAULT_EMAIL_SENDER;
    const info = await mailer_1.transporter.sendMail({
        from,
        to: input.recipient,
        subject: input.subject,
        text: input.body,
    });
    if (info.rejected.length) {
        throw new Error(`Email rejected: ${info.rejected.join(", ")}`);
    }
    await persistEmail(input, from, info);
    return {
        messageId: info.messageId,
    };
};
exports.sendEmailMessage = sendEmailMessage;
const sendEmailFromEvent = async (event) => {
    const sentKey = `email-event:sent:${event.eventId}`;
    const lockKey = `email-event:lock:${event.eventId}`;
    if (await redis_1.default.get(sentKey)) {
        console.log(`Email event already processed: ${event.eventId}`);
        return;
    }
    const lockAcquired = await redis_1.default.set(lockKey, "1", "EX", EVENT_LOCK_TTL_SECONDS, "NX");
    if (!lockAcquired) {
        console.log(`Email event is already processing: ${event.eventId}`);
        return;
    }
    try {
        await (0, exports.sendEmailMessage)(event);
        await redis_1.default.set(sentKey, "1", "EX", SENT_EVENT_TTL_SECONDS);
    }
    catch (error) {
        await redis_1.default.del(lockKey);
        throw error;
    }
};
exports.sendEmailFromEvent = sendEmailFromEvent;
const listEmails = async ({ page, limit, recipient, source, }) => {
    const where = {
        ...(recipient ? { recipient } : {}),
        ...(source ? { source } : {}),
    };
    const [emails, total] = await Promise.all([
        prisma_1.prisma.email.findMany({
            where,
            orderBy: {
                sentAt: "desc",
            },
            skip: (page - 1) * limit,
            take: limit,
        }),
        prisma_1.prisma.email.count({ where }),
    ]);
    return {
        emails,
        meta: {
            page,
            limit,
            total,
            totalPages: Math.ceil(total / limit),
        },
    };
};
exports.listEmails = listEmails;
//# sourceMappingURL=email.service.js.map