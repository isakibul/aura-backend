"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.signAccessToken = exports.getJwtSecret = exports.ACCESS_TOKEN_EXPIRES_IN = void 0;
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const DEFAULT_JWT_SECRET = "super_secret_key";
exports.ACCESS_TOKEN_EXPIRES_IN = "1h";
const getJwtSecret = () => {
    const secret = process.env.JWT_SECRET;
    if (!secret || secret === DEFAULT_JWT_SECRET) {
        throw new Error("JWT_SECRET is not configured");
    }
    return secret;
};
exports.getJwtSecret = getJwtSecret;
const signAccessToken = (user) => {
    return jsonwebtoken_1.default.sign({
        userId: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
    }, (0, exports.getJwtSecret)(), {
        expiresIn: exports.ACCESS_TOKEN_EXPIRES_IN,
    });
};
exports.signAccessToken = signAccessToken;
//# sourceMappingURL=jwt.js.map