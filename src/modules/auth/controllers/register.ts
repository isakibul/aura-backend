import bcrypt from "bcrypt";
import type { NextFunction, Request, Response } from "express";
import { prisma } from "@/lib/prisma";
import { dispatchEmailEvent } from "@/modules/email/email.service";
import { UserCreateSchema } from "../auth.schema";
import {
  generateVerificationCode,
  hashVerificationCode,
} from "../services/verification.service";

const register = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const parsedBody = UserCreateSchema.safeParse(req.body);
    if (!parsedBody.success) {
      return res.status(400).json({ error: parsedBody.error.message });
    }

    const existingUser = await prisma.user.findUnique({
      where: { email: parsedBody.data.email },
    });

    if (existingUser) {
      return res.status(200).json({
        message:
          "If this email is eligible, a verification message will be sent shortly.",
      });
    }

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(parsedBody.data.password, salt);

    const code = generateVerificationCode();
    const hashedCode = await hashVerificationCode(code);

    let registration;
    try {
      registration = await prisma.$transaction(async (tx) => {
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

        await tx.userProfile.create({
          data: {
            authUserId: createdUser.id,
            name: createdUser.name,
            email: createdUser.email,
          },
        });

        const verificationCode = await tx.verificationCode.create({
          data: {
            code: hashedCode,
            userId: createdUser.id,
            expiresAt: new Date(Date.now() + 1000 * 60 * 15),
          },
          select: { id: true },
        });

        return {
          user: createdUser,
          verificationCodeId: verificationCode.id,
        };
      });
    } catch (error) {
      if (typeof error === "object" && error && "code" in error) {
        const errCode = (error as { code?: string }).code;
        if (errCode === "P2002") {
          return res.status(200).json({
            message:
              "If this email is eligible, a verification message will be sent shortly.",
          });
        }
      }
      throw error;
    }

    const { user, verificationCodeId } = registration;

    dispatchEmailEvent({
      eventId: `${user.id}:verification-email:${verificationCodeId}`,
      recipient: user.email,
      subject: "Verify your email",
      body: `Your verification code is ${code}`,
      source: "user_registration",
    });

    return res.status(201).json({
      message:
        "User registered successfully. Check your email for verification code.",
      user,
    });
  } catch (error) {
    next(error);
  }
};

export default register;
