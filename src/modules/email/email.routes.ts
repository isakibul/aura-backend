import { Router } from "express";
import { requireAdmin, requireAdminViewer, requireAuth } from "@/middlewares/auth";
import { deleteEmail, getEmails, sendEmail } from "./controllers";

export const emailRouter = Router();

emailRouter.post("/emails/send", requireAuth, requireAdmin, sendEmail);
emailRouter.get("/emails", requireAuth, requireAdminViewer, getEmails);
emailRouter.delete("/emails/:id", requireAuth, requireAdmin, deleteEmail);
