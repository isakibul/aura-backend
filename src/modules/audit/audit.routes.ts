import { Router } from "express";
import { requireAdminViewer, requireAuth } from "@/middlewares/auth";
import { getAuditLogs } from "./controllers";

export const auditRouter = Router();

auditRouter.get("/audit-logs", requireAuth, requireAdminViewer, getAuditLogs);
