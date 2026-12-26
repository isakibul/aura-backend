import { Router } from "express";
import { requireAdmin, requireAuth } from "@/middlewares/auth";
import { deleteEmail, getEmails, sendEmail } from "./controllers";

export const emailRouter = Router();

emailRouter.post("/emails/send", requireAuth, requireAdmin, sendEmail);
emailRouter.get("/emails", requireAuth, requireAdmin, getEmails);
emailRouter.delete("/emails/:id", requireAuth, requireAdmin, deleteEmail);
