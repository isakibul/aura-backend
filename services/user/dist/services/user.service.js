"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getAuthorizedUser = exports.updateUserRecord = exports.getUserProfileForAuthenticatedUser = exports.createUserProfileForAuthenticatedUser = exports.createUserRecord = void 0;
const auth_1 = require("../lib/auth");
const prisma_1 = require("../lib/prisma");
const createUserRecord = async (input) => {
    const existingUser = await prisma_1.prisma.user.findUnique({
        where: { authUserId: input.authUserId },
    });
    if (existingUser) {
        return {
            status: "exists",
            user: existingUser,
        };
    }
    try {
        const user = await prisma_1.prisma.user.create({
            data: input,
        });
        return {
            status: "created",
            user,
        };
    }
    catch (error) {
        if (typeof error === "object" && error && "code" in error) {
            const code = error.code;
            if (code === "P2002") {
                return {
                    status: "conflict",
                    message: "User already exists",
                };
            }
        }
        throw error;
    }
};
exports.createUserRecord = createUserRecord;
const createUserProfileForAuthenticatedUser = async (input, authUser) => {
    return (0, exports.createUserRecord)({
        authUserId: authUser.id,
        email: input.email || authUser.email,
        name: input.name || authUser.name,
        address: input.address,
        phone: input.phone,
    });
};
exports.createUserProfileForAuthenticatedUser = createUserProfileForAuthenticatedUser;
const getUserProfileForAuthenticatedUser = async (authUser) => {
    const user = await prisma_1.prisma.user.findUnique({
        where: { authUserId: authUser.id },
    });
    if (!user) {
        return { status: "not_found" };
    }
    return { status: "found", user };
};
exports.getUserProfileForAuthenticatedUser = getUserProfileForAuthenticatedUser;
const updateUserRecord = async (id, input, authUser) => {
    const user = await prisma_1.prisma.user.findUnique({
        where: { id },
    });
    if (!user) {
        return { status: "not_found" };
    }
    if (!(0, auth_1.isAdmin)(authUser) && user.authUserId !== authUser.id) {
        return { status: "forbidden" };
    }
    try {
        const updatedUser = await prisma_1.prisma.user.update({
            where: { id },
            data: input,
        });
        return {
            status: "updated",
            user: updatedUser,
        };
    }
    catch (error) {
        if (typeof error === "object" && error && "code" in error) {
            const code = error.code;
            if (code === "P2002") {
                return {
                    status: "conflict",
                    message: "User already exists",
                };
            }
        }
        throw error;
    }
};
exports.updateUserRecord = updateUserRecord;
const getAuthorizedUser = async ({ id, field, authUser, }) => {
    const user = field === "authUserId"
        ? await prisma_1.prisma.user.findUnique({ where: { authUserId: id } })
        : await prisma_1.prisma.user.findUnique({ where: { id } });
    if (!user) {
        return { status: "not_found" };
    }
    if (!(0, auth_1.isAdmin)(authUser) && user.authUserId !== authUser.id) {
        return { status: "forbidden" };
    }
    return {
        status: "found",
        user,
    };
};
exports.getAuthorizedUser = getAuthorizedUser;
//# sourceMappingURL=user.service.js.map