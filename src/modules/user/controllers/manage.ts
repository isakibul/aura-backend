import type { NextFunction, Request, Response } from "express";
import { getAuthenticatedUser, isAdmin } from "@/lib/auth";
import {
  UserCreateSchema,
  UserLookupQuerySchema,
  UserUpdateSchema,
} from "../user.schema";
import {
  createUserRecord,
  getAuthorizedUser,
  updateUserRecord,
} from "../user.service";

export const createUser = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const authUser = getAuthenticatedUser(req);
    if (!authUser) {
      return res.status(401).json({ message: "Unauthorized" });
    }
    if (!isAdmin(authUser)) {
      return res.status(403).json({ message: "Forbidden" });
    }

    const parsedBody = UserCreateSchema.safeParse(req.body);
    if (!parsedBody.success) {
      return res.status(400).json({ message: parsedBody.error.message });
    }

    const result = await createUserRecord(parsedBody.data);
    if (result.status === "conflict") {
      return res.status(409).json({ message: result.message });
    }

    return res
      .status(result.status === "created" ? 201 : 200)
      .json(result.user);
  } catch (error) {
    next(error);
  }
};

export const getUserById = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const authUser = getAuthenticatedUser(req);
    if (!authUser) {
      return res.status(401).json({ message: "Unauthorized" });
    }

    const parsedQuery = UserLookupQuerySchema.safeParse(req.query);
    if (!parsedQuery.success) {
      return res.status(400).json({ message: parsedQuery.error.message });
    }

    const field = parsedQuery.data.filed || parsedQuery.data.field;
    const userId = String(req.params.id);
    const result = await getAuthorizedUser({ id: userId, field, authUser });

    if (result.status === "not_found") {
      return res.status(404).json({ message: "User not found" });
    }
    if (result.status === "forbidden") {
      return res.status(403).json({ message: "Forbidden" });
    }

    return res.json(result.user);
  } catch (error) {
    next(error);
  }
};

export const updateUser = async (
  req: Request<{ id: string }>,
  res: Response,
  next: NextFunction,
) => {
  try {
    const authUser = getAuthenticatedUser(req);
    if (!authUser) {
      return res.status(401).json({ message: "Unauthorized" });
    }

    const parsedBody = UserUpdateSchema.safeParse(req.body);
    if (!parsedBody.success) {
      return res.status(400).json({ message: parsedBody.error.message });
    }

    const result = await updateUserRecord(
      req.params.id,
      parsedBody.data,
      authUser,
    );
    if (result.status === "not_found") {
      return res.status(404).json({ message: "User not found" });
    }
    if (result.status === "forbidden") {
      return res.status(403).json({ message: "Forbidden" });
    }
    if (result.status === "conflict") {
      return res.status(409).json({ message: result.message });
    }

    return res.status(200).json(result.user);
  } catch (error) {
    next(error);
  }
};
