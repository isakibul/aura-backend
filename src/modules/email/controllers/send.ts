import type { NextFunction, Request, Response } from "express";
import { getAuthenticatedUser, isAdmin } from "@/lib/auth";
import { EmailCreateSchema } from "../email.schema";
import { sendEmailMessage } from "../email.service";

export const sendEmail = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const user = getAuthenticatedUser(req);
    if (!user) {
      return res.status(401).json({ message: "Unauthorized" });
    }
    if (!isAdmin(user)) {
      return res.status(403).json({ message: "Forbidden" });
    }

    const parsedBody = EmailCreateSchema.safeParse(req.body);
    if (!parsedBody.success) {
      return res.status(400).json({ error: parsedBody.error.message });
    }

    const result = await sendEmailMessage({
      ...parsedBody.data,
      senderOverrideAllowed: isAdmin(user),
    });

    return res.status(200).json({
      message: "Email sent successfully",
      messageId: result.messageId,
    });
  } catch (error) {
    next(error);
  }
};
