import type { NextFunction, Request, Response } from "express";
import { getAuthenticatedUser } from "@/lib/auth";
import { AddressCreateSchema, AddressUpdateSchema } from "../address.schema";
import {
  createUserAddress,
  deleteUserAddress,
  listUserAddresses,
  updateUserAddress,
} from "../address.service";

export const getAddresses = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const user = getAuthenticatedUser(req);
    if (!user) return res.status(401).json({ message: "Unauthorized" });

    const data = await listUserAddresses(user.id);
    return res.json({ data });
  } catch (err) {
    next(err);
  }
};

export const createAddress = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const user = getAuthenticatedUser(req);
    if (!user) return res.status(401).json({ message: "Unauthorized" });

    const parsed = AddressCreateSchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ errors: parsed.error.message });

    const address = await createUserAddress(user.id, parsed.data);
    return res.status(201).json(address);
  } catch (err) {
    next(err);
  }
};

export const updateAddress = async (
  req: Request<{ id: string }>,
  res: Response,
  next: NextFunction,
) => {
  try {
    const user = getAuthenticatedUser(req);
    if (!user) return res.status(401).json({ message: "Unauthorized" });

    const parsed = AddressUpdateSchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ errors: parsed.error.message });

    const result = await updateUserAddress(req.params.id, user.id, parsed.data);
    if (result.status === "not_found") return res.status(404).json({ message: "Address not found" });
    if (result.status === "forbidden") return res.status(403).json({ message: "Forbidden" });

    return res.json(result.address);
  } catch (err) {
    next(err);
  }
};

export const deleteAddress = async (
  req: Request<{ id: string }>,
  res: Response,
  next: NextFunction,
) => {
  try {
    const user = getAuthenticatedUser(req);
    if (!user) return res.status(401).json({ message: "Unauthorized" });

    const result = await deleteUserAddress(req.params.id, user.id);
    if (result.status === "not_found") return res.status(404).json({ message: "Address not found" });
    if (result.status === "forbidden") return res.status(403).json({ message: "Forbidden" });

    return res.json({ message: "Address deleted" });
  } catch (err) {
    next(err);
  }
};
