import { Router } from "express";
import { requireAuth } from "@/middlewares/auth";
import {
  createAddress,
  deleteAddress,
  getAddresses,
  updateAddress,
} from "./controllers";

export const addressRouter = Router();

addressRouter.get("/addresses", requireAuth, getAddresses);
addressRouter.post("/addresses", requireAuth, createAddress);
addressRouter.put("/addresses/:id", requireAuth, updateAddress);
addressRouter.delete("/addresses/:id", requireAuth, deleteAddress);
