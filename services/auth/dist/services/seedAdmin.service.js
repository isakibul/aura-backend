"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.seedAdminUser = void 0;
const axios_1 = __importDefault(require("axios"));
const bcrypt_1 = __importDefault(require("bcrypt"));
const config_1 = require("../config");
const prisma_1 = require("../lib/prisma");
const seedAdminUser = async (options = {}) => {
    const email = (options.email ?? config_1.ADMIN_EMAIL).trim().toLowerCase();
    const password = options.password ?? config_1.ADMIN_PASSWORD;
    const name = (options.name ?? config_1.ADMIN_NAME).trim() || "Admin";
    const logger = options.logger;
    if (!email || !password) {
        return { status: "skipped", reason: "missing_env" };
    }
    if (password.length < 8) {
        logger?.warn("admin_seed_skipped", {
            reason: "ADMIN_PASSWORD must be at least 8 characters",
        });
        return { status: "skipped", reason: "weak_password" };
    }
    const existing = await prisma_1.prisma.user.findUnique({
        where: { email },
        select: { id: true, role: true, verified: true, status: true },
    });
    if (existing) {
        if (existing.role !== "ADMIN" ||
            !existing.verified ||
            existing.status !== "ACTIVE") {
            await prisma_1.prisma.user.update({
                where: { id: existing.id },
                data: { role: "ADMIN", verified: true, status: "ACTIVE" },
            });
            logger?.info("admin_promoted", { email });
            return { status: "promoted", userId: existing.id };
        }
        return { status: "exists", userId: existing.id };
    }
    const hashedPassword = await bcrypt_1.default.hash(password, 10);
    const created = await prisma_1.prisma.user.create({
        data: {
            name,
            email,
            password: hashedPassword,
            role: "ADMIN",
            verified: true,
            status: "ACTIVE",
        },
        select: { id: true, name: true, email: true },
    });
    // Best-effort profile sync to user service
    await axios_1.default
        .post(`${config_1.USER_SERVICE}/users`, {
        authUserId: created.id,
        name: created.name,
        email: created.email,
    }, {
        headers: {
            "x-internal-gateway-secret": config_1.INTERNAL_GATEWAY_SECRET,
            "x-internal-service": "auth",
        },
        timeout: 3000,
    })
        .catch(() => { });
    logger?.info("admin_seeded", { email: created.email, userId: created.id });
    return { status: "created", userId: created.id };
};
exports.seedAdminUser = seedAdminUser;
//# sourceMappingURL=seedAdmin.service.js.map