import type { NextFunction, Request, Response } from "express";
import { INTERNAL_GATEWAY_SECRET } from "@/config";

const DEFAULT_FALLBACK_SECRET = "local_internal_gateway_secret";

export type InternalOnlyOptions = {
  secret: string;
  allowPaths?: string[];
  fallbackSecret?: string;
};

export const createInternalOnlyMiddleware = ({
  secret,
  allowPaths = ["/health"],
  fallbackSecret = DEFAULT_FALLBACK_SECRET,
}: InternalOnlyOptions) => {
  return (req: Request, res: Response, next: NextFunction) => {
    if (allowPaths.includes(req.path)) {
      return next();
    }

    if (process.env.NODE_ENV === "production" && secret === fallbackSecret) {
      return res
        .status(500)
        .json({ message: "Internal secret is not configured" });
    }

    if (req.headers["x-internal-gateway-secret"] !== secret) {
      return res.status(403).json({ message: "Forbidden" });
    }

    return next();
  };
};

export const internalOnly = createInternalOnlyMiddleware({
  secret: INTERNAL_GATEWAY_SECRET,
});
