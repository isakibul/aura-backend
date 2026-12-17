import { Router } from "express";
import { requireAuth } from "@/middlewares/auth";
import {
  createMyUser,
  createUser,
  getMyUser,
  getUserById,
  updateUser,
} from "./controllers";

export const userRouter = Router();

userRouter.post("/users/me", requireAuth, createMyUser);
userRouter.get("/users/me", requireAuth, getMyUser);
userRouter.post("/users", requireAuth, createUser);
userRouter.get("/users/:id", requireAuth, getUserById);
userRouter.put("/users/:id", requireAuth, updateUser);
