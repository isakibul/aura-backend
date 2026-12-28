import type { Request } from "express";

export type AuthenticatedUser = {
  id: string;
  email: string;
  name: string;
  role: string;
};

declare module "express-serve-static-core" {
  interface Request {
    user?: AuthenticatedUser;
  }
}

export const getAuthenticatedUser = (
  req: Request,
): AuthenticatedUser | null => req.user ?? null;

export const isSuperAdmin = (user: AuthenticatedUser | null) =>
  user?.role === "SUPERADMIN";

export const isDemoAdmin = (user: AuthenticatedUser | null) =>
  user?.role === "DEMO_ADMIN";

export const isAdmin = (user: AuthenticatedUser | null) =>
  user?.role === "ADMIN" || user?.role === "SUPERADMIN";

export const isAdminViewer = (user: AuthenticatedUser | null) =>
  user?.role === "DEMO_ADMIN" ||
  user?.role === "ADMIN" ||
  user?.role === "SUPERADMIN";
