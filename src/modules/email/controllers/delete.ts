import type { NextFunction, Request, Response } from "express";
import { recordAuditLog } from "@/lib/audit";
import { getAuthenticatedUser, isAdmin } from "@/lib/auth";
import { deleteEmailRecord } from "../email.service";

export const deleteEmail = async (
  req: Request<{ id: string }>,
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

    const result = await deleteEmailRecord(req.params.id);
    if (result.status === "not_found") {
      return res.status(404).json({ message: "Email not found" });
    }

    recordAuditLog({
      actor: user,
      action: "DELETE_EMAIL",
      entity: "Email",
      entityId: req.params.id,
      metadata: {
        recipient: result.email.recipient,
        subject: result.email.subject,
      },
    });

    return res.status(200).json({ message: "Email deleted" });
  } catch (error) {
    next(error);
  }
};
