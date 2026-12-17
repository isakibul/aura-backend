import type { NextFunction, Request, Response } from "express";
import { getAuthenticatedUser } from "@/lib/auth";
import { UserProfileCreateSchema } from "../user.schema";
import {
  createUserProfileForAuthenticatedUser,
  getUserProfileForAuthenticatedUser,
} from "../user.service";

export const createMyUser = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const authUser = getAuthenticatedUser(req);
    if (!authUser) {
      return res.status(401).json({ message: "Unauthorized" });
    }

    const parsedBody = UserProfileCreateSchema.safeParse(req.body);
    if (!parsedBody.success) {
      return res.status(400).json({ message: parsedBody.error.message });
    }

    const result = await createUserProfileForAuthenticatedUser(
      parsedBody.data,
      authUser,
    );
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

export const getMyUser = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const authUser = getAuthenticatedUser(req);
    if (!authUser) {
      return res.status(401).json({ message: "Unauthorized" });
    }

    const result = await getUserProfileForAuthenticatedUser(authUser);
    if (result.status === "not_found") {
      return res.status(404).json({ message: "User not found" });
    }

    return res.status(200).json(result.user);
  } catch (error) {
    next(error);
  }
};
