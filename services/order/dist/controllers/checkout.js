"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const auth_1 = require("../lib/auth");
const schemas_1 = require("../schemas");
const services_1 = require("../services");
const checkout = async (req, res, next) => {
    try {
        const user = await (0, auth_1.getAuthenticatedUser)(req);
        if (!user) {
            return res.status(401).json({ message: "Unauthorized" });
        }
        /**
         * Validate request body
         */
        const parsedBody = schemas_1.OrderSchema.safeParse(req.body);
        if (!parsedBody.success) {
            return res.status(400).json({ errors: parsedBody.error.message });
        }
        const { cartSessionId, shippingName, shippingPhone, shippingAddress, paymentMethod, } = parsedBody.data;
        const hasShipping = Boolean(shippingName || shippingPhone || shippingAddress);
        const result = hasShipping
            ? await (0, services_1.checkoutCart)(cartSessionId, user, {
                shippingName,
                shippingPhone,
                shippingAddress,
                paymentMethod,
            })
            : await (0, services_1.checkoutCart)(cartSessionId, user);
        if (result.status === "forbidden") {
            return res.status(403).json({ message: "Forbidden" });
        }
        if (result.status === "empty_cart") {
            return res.status(400).json({ message: "Cart is empty" });
        }
        return res
            .status(result.status === "created" ? 201 : 200)
            .json(result.order);
    }
    catch (error) {
        next(error);
    }
};
exports.default = checkout;
//# sourceMappingURL=checkout.js.map