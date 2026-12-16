import { Router, type NextFunction, type Request, type Response } from "express";
import { getAuthenticatedUser, isAdmin } from "@/lib/auth";
import { requireAuth } from "@/middlewares/auth";
import { EmailCreateSchema, EmailQuerySchema } from "./email.schema";
import { listEmails, sendEmailMessage } from "./email.service";

const sendEmail = async (req: Request, res: Response, next: NextFunction) => {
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

const getEmails = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const user = getAuthenticatedUser(req);
    if (!user) {
      return res.status(401).json({ message: "Unauthorized" });
    }

    if (!isAdmin(user)) {
      return res.status(403).json({ message: "Forbidden" });
    }

    const parsedQuery = EmailQuerySchema.safeParse(req.query);
    if (!parsedQuery.success) {
      return res.status(400).json({ errors: parsedQuery.error.message });
    }

    const { emails, meta } = await listEmails(parsedQuery.data);

    return res.status(200).json({
      data: emails,
      meta,
    });
  } catch (error) {
    next(error);
  }
};

export const emailRouter = Router();

emailRouter.post("/emails/send", requireAuth, sendEmail);
emailRouter.get("/emails", requireAuth, getEmails);
