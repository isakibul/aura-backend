import { Router } from "express";
import { requireAuth } from "@/middlewares/auth";
import { getEmails, sendEmail } from "./controllers";

export const emailRouter = Router();

emailRouter.post("/emails/send", requireAuth, sendEmail);
emailRouter.get("/emails", requireAuth, getEmails);
