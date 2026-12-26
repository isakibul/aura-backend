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

const getHeaderValue = (value: string | string[] | undefined) => {
  if (Array.isArray(value)) {
    return value[0]?.trim() || "";
  }
  return typeof value === "string" ? value.trim() : "";
};

export const getAuthenticatedUser = (
  req: Request,
): AuthenticatedUser | null => {
  if (req.user) {
    return req.user;
  }

  const id = getHeaderValue(req.headers["x-user-id"]);
  const email = getHeaderValue(req.headers["x-user-email"]);
  const name = getHeaderValue(req.headers["x-user-name"]);
  const role = getHeaderValue(req.headers["x-user-role"]) || "USER";

  if (!id || !email || !name) {
    return null;
  }

  return { id, email, name, role };
};

export const isSuperAdmin = (user: AuthenticatedUser | null) =>
  user?.role === "SUPERADMIN";

export const isAdmin = (user: AuthenticatedUser | null) =>
  user?.role === "ADMIN" || user?.role === "SUPERADMIN";
