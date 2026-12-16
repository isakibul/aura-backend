"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const config_1 = require("../config");
const prisma_1 = require("../lib/prisma");
const queue_1 = __importStar(require("../lib/queue"));
const verification_service_1 = require("../services/verification.service");
const axios_1 = __importDefault(require("axios"));
const bcrypt_1 = __importDefault(require("bcrypt"));
const auth_schema_1 = require("../schemas/auth.schema");
const register = async (req, res, next) => {
    try {
        /**
         * Validate the request body
         */
        const parsedBody = auth_schema_1.UserCreateSchema.safeParse(req.body);
        if (!parsedBody.success) {
            return res.status(400).json({
                error: parsedBody.error.message,
            });
        }
        /**
         * Check if the user already exists
         */
        const existingUser = await prisma_1.prisma.user.findUnique({
            where: {
                email: parsedBody.data.email,
            },
        });
        if (existingUser) {
            // Avoid user enumeration: behave the same whether the email exists or not.
            return res.status(200).json({
                message: "If this email is eligible, a verification message will be sent shortly.",
            });
        }
        /**
         * Hash the password
         */
        const salt = await bcrypt_1.default.genSalt(10);
        const hashedPassword = await bcrypt_1.default.hash(parsedBody.data.password, salt);
        /**
         * Create the auth user
         */
        const code = (0, verification_service_1.generateVerificationCode)();
        const hashedCode = await (0, verification_service_1.hashVerificationCode)(code);
        let registration;
        try {
            registration = await prisma_1.prisma.$transaction(async (tx) => {
                const createdUser = await tx.user.create({
                    data: {
                        ...parsedBody.data,
                        password: hashedPassword,
                    },
                    select: {
                        id: true,
                        email: true,
                        name: true,
                        role: true,
                        status: true,
                        verified: true,
                    },
                });
                const verificationCode = await tx.verificationCode.create({
                    data: {
                        code: hashedCode,
                        userId: createdUser.id,
                        expiresAt: new Date(Date.now() + 1000 * 60 * 15),
                    },
                    select: {
                        id: true,
                    },
                });
                return {
                    user: createdUser,
                    verificationCodeId: verificationCode.id,
                };
            });
        }
        catch (error) {
            if (typeof error === "object" && error && "code" in error) {
                const code = error.code;
                if (code === "P2002") {
                    // Avoid user enumeration on unique constraint race.
                    return res.status(200).json({
                        message: "If this email is eligible, a verification message will be sent shortly.",
                    });
                }
            }
            throw error;
        }
        const { user, verificationCodeId } = registration;
        /**
         * Create user profile by calling the user service
         */
        try {
            await axios_1.default.post(`${config_1.USER_SERVICE}/users`, {
                authUserId: user.id,
                name: user.name,
                email: user.email,
            }, {
                timeout: 5000,
                headers: {
                    "x-internal-gateway-secret": config_1.INTERNAL_GATEWAY_SECRET,
                    "x-internal-service": "auth",
                },
            });
        }
        catch (error) {
            await prisma_1.prisma.user.delete({
                where: { id: user.id },
            });
            throw error;
        }
        await (0, queue_1.default)(queue_1.EMAIL_ROUTING_KEYS.VERIFICATION_REQUESTED, {
            eventId: `${user.id}:verification-email:${verificationCodeId}`,
            userId: user.id,
            recipient: user.email,
            subject: "Verify your email",
            body: `Your verification code is ${code}`,
            source: "user_registration",
        });
        return res.status(201).json({
            message: "User registered successfully. Check your email for verification code.",
            user,
        });
    }
    catch (error) {
        next(error);
    }
};
exports.default = register;
//# sourceMappingURL=register.js.map