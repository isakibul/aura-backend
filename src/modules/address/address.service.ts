import { prisma } from "@/lib/prisma";
import type { AddressCreateInput, AddressUpdateInput } from "./address.schema";

export const listUserAddresses = async (userId: string) => {
  return prisma.shippingAddress.findMany({
    where: { userId },
    orderBy: [{ isDefault: "desc" }, { createdAt: "desc" }],
  });
};

export const createUserAddress = async (userId: string, input: AddressCreateInput) => {
  const existingCount = await prisma.shippingAddress.count({ where: { userId } });
  const shouldBeDefault = input.isDefault || existingCount === 0;

  if (shouldBeDefault) {
    await prisma.shippingAddress.updateMany({
      where: { userId, isDefault: true },
      data: { isDefault: false },
    });
  }

  return prisma.shippingAddress.create({
    data: {
      userId,
      label: input.label,
      recipientName: input.recipientName,
      phone: input.phone,
      street: input.street,
      city: input.city,
      postalCode: input.postalCode ?? null,
      country: input.country,
      isDefault: shouldBeDefault,
    },
  });
};

export const updateUserAddress = async (
  id: string,
  userId: string,
  input: AddressUpdateInput,
) => {
  const existing = await prisma.shippingAddress.findUnique({ where: { id } });
  if (!existing) return { status: "not_found" as const };
  if (existing.userId !== userId) return { status: "forbidden" as const };

  if (input.isDefault) {
    await prisma.shippingAddress.updateMany({
      where: { userId, isDefault: true, id: { not: id } },
      data: { isDefault: false },
    });
  }

  const address = await prisma.shippingAddress.update({
    where: { id },
    data: {
      ...(input.label !== undefined ? { label: input.label } : {}),
      ...(input.recipientName !== undefined ? { recipientName: input.recipientName } : {}),
      ...(input.phone !== undefined ? { phone: input.phone } : {}),
      ...(input.street !== undefined ? { street: input.street } : {}),
      ...(input.city !== undefined ? { city: input.city } : {}),
      ...(input.postalCode !== undefined ? { postalCode: input.postalCode } : {}),
      ...(input.country !== undefined ? { country: input.country } : {}),
      ...(input.isDefault !== undefined ? { isDefault: input.isDefault } : {}),
    },
  });

  return { status: "updated" as const, address };
};

export const deleteUserAddress = async (id: string, userId: string) => {
  const existing = await prisma.shippingAddress.findUnique({ where: { id } });
  if (!existing) return { status: "not_found" as const };
  if (existing.userId !== userId) return { status: "forbidden" as const };

  await prisma.shippingAddress.delete({ where: { id } });

  if (existing.isDefault) {
    const next = await prisma.shippingAddress.findFirst({
      where: { userId },
      orderBy: { createdAt: "desc" },
    });
    if (next) {
      await prisma.shippingAddress.update({
        where: { id: next.id },
        data: { isDefault: true },
      });
    }
  }

  return { status: "deleted" as const };
};
