"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const config_1 = require("./config");
const rabbitmq_1 = require("./lib/rabbitmq");
const schemas_1 = require("./schemas");
const email_service_1 = require("./services/email.service");
(0, rabbitmq_1.receiveFromQueue)("email.order_confirmation.requested", "email.order_confirmation.requested", config_1.ORDER_EXCHANGE, async (msg) => {
    const parsedMessage = schemas_1.OrderConfirmationEventSchema.parse(JSON.parse(msg));
    await (0, email_service_1.sendEmailFromEvent)(parsedMessage);
    console.log(`Order confirmation email sent for order ${parsedMessage.orderId}`);
}).catch((error) => {
    console.error("Failed to start email RabbitMQ consumer", error);
});
(0, rabbitmq_1.receiveFromQueue)("email.verification.requested", "email.verification.requested", config_1.EMAIL_EXCHANGE, async (msg) => {
    const parsedMessage = schemas_1.AuthEmailEventSchema.parse(JSON.parse(msg));
    await (0, email_service_1.sendEmailFromEvent)(parsedMessage);
    console.log(`Verification email sent for user ${parsedMessage.userId}`);
}).catch((error) => {
    console.error("Failed to start verification email RabbitMQ consumer", error);
});
(0, rabbitmq_1.receiveFromQueue)("email.verification_success.requested", "email.verification_success.requested", config_1.EMAIL_EXCHANGE, async (msg) => {
    const parsedMessage = schemas_1.AuthEmailEventSchema.parse(JSON.parse(msg));
    await (0, email_service_1.sendEmailFromEvent)(parsedMessage);
    console.log(`Verification success email sent for user ${parsedMessage.userId}`);
}).catch((error) => {
    console.error("Failed to start verification success email RabbitMQ consumer", error);
});
//# sourceMappingURL=receiver.js.map