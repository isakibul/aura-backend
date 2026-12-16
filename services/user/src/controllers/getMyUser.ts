import { getAuthenticatedUser } from "@/lib/auth";
import { getUserProfileForAuthenticatedUser } from "@/services";
import { NextFunction, Request, Response } from "express";

const getMyUser = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const authUser = await getAuthenticatedUser(req);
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

export default getMyUser;
