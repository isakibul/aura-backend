"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.AuthEmailEventSchema = exports.OrderConfirmationEventSchema = exports.EmailQuerySchema = exports.EmailCreateSchema = void 0;
const zod_1 = require("zod");
exports.EmailCreateSchema = zod_1.z.object({
    recipient: zod_1.z.string().email(),
    subject: zod_1.z.string().trim().min(1).max(255),
    body: zod_1.z.string().trim().min(1).max(10000),
    source: zod_1.z.string().trim().min(1).max(100),
    sender: zod_1.z.string().email().optional(),
});
exports.EmailQuerySchema = zod_1.z.object({
    page: zod_1.z.coerce.number().int().positive().optional().default(1),
    limit: zod_1.z.coerce.number().int().positive().max(100).optional().default(20),
    recipient: zod_1.z.string().email().optional(),
    source: zod_1.z.string().trim().min(1).max(100).optional(),
});
exports.OrderConfirmationEventSchema = exports.EmailCreateSchema.extend({
    eventId: zod_1.z.string().min(1),
    orderId: zod_1.z.string().min(1),
});
exports.AuthEmailEventSchema = exports.EmailCreateSchema.extend({
    eventId: zod_1.z.string().min(1),
    userId: zod_1.z.string().min(1),
});
//# sourceMappingURL=email.schema.js.map