import { Router } from "express";
import { requireAdmin, requireAuth } from "@/middlewares/auth";
import { getAuditLogs } from "./controllers";

export const auditRouter = Router();

auditRouter.get("/audit-logs", requireAuth, requireAdmin, getAuditLogs);
