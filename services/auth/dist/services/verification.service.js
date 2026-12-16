"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.compareVerificationCode = exports.hashVerificationCode = exports.generateVerificationCode = void 0;
const bcrypt_1 = __importDefault(require("bcrypt"));
const crypto_1 = require("crypto");
const generateVerificationCode = () => {
    return (0, crypto_1.randomInt)(100000, 1000000).toString();
};
exports.generateVerificationCode = generateVerificationCode;
const hashVerificationCode = async (code) => {
    return bcrypt_1.default.hash(code, 10);
};
exports.hashVerificationCode = hashVerificationCode;
const compareVerificationCode = async (code, hash) => {
    return bcrypt_1.default.compare(code, hash);
};
exports.compareVerificationCode = compareVerificationCode;
//# sourceMappingURL=verification.service.js.map