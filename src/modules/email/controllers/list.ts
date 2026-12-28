import type { NextFunction, Request, Response } from "express";
import { getAuthenticatedUser, isAdminViewer } from "@/lib/auth";
import { EmailQuerySchema } from "../email.schema";
import { listEmails } from "../email.service";

export const getEmails = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const user = getAuthenticatedUser(req);
    if (!user) {
      return res.status(401).json({ message: "Unauthorized" });
    }
    if (!isAdminViewer(user)) {
      return res.status(403).json({ message: "Forbidden" });
    }

    const parsedQuery = EmailQuerySchema.safeParse(req.query);
    if (!parsedQuery.success) {
      return res.status(400).json({ errors: parsedQuery.error.message });
    }

    const { emails, meta } = await listEmails(parsedQuery.data);

    return res.status(200).json({ data: emails, meta });
  } catch (error) {
    next(error);
  }
};
