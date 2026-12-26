import type { Coupon } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import type { CouponCreateInput, CouponUpdateInput } from "./coupon.schema";

export const serializeCoupon = (coupon: Coupon) => ({
  ...coupon,
  discountValue: Number(coupon.discountValue),
  minOrderAmount: Number(coupon.minOrderAmount),
  maxDiscount: coupon.maxDiscount !== null ? Number(coupon.maxDiscount) : null,
});

export const evaluateCoupon = async (rawCode: string, subtotal: number) => {
  const code = rawCode.trim().toUpperCase();
  const coupon = await prisma.coupon.findUnique({ where: { code } });

  if (!coupon || !coupon.active) {
    return { valid: false as const, message: "Invalid or inactive coupon code" };
  }
  if (coupon.expiresAt && coupon.expiresAt < new Date()) {
    return { valid: false as const, message: "This coupon has expired" };
  }
  if (coupon.usageLimit !== null && coupon.usedCount >= coupon.usageLimit) {
    return { valid: false as const, message: "Coupon usage limit has been reached" };
  }

  const minOrder = Number(coupon.minOrderAmount);
  if (subtotal < minOrder) {
    return {
      valid: false as const,
      message: `Minimum order of $${minOrder.toFixed(2)} required for ${coupon.code}`,
    };
  }

  const value = Number(coupon.discountValue);
  let discount =
    coupon.discountType === "PERCENTAGE" ? (subtotal * value) / 100 : value;

  if (coupon.maxDiscount !== null) {
    discount = Math.min(discount, Number(coupon.maxDiscount));
  }
  discount = Math.min(Number(discount.toFixed(2)), subtotal);

  return {
    valid: true as const,
    discount,
    coupon: serializeCoupon(coupon),
  };
};

export const listCoupons = async () => {
  const coupons = await prisma.coupon.findMany({
    orderBy: { createdAt: "desc" },
  });
  return coupons.map(serializeCoupon);
};

export const createCouponRecord = async (input: CouponCreateInput) => {
  try {
    const coupon = await prisma.coupon.create({
      data: {
        code: input.code,
        description: input.description ?? null,
        discountType: input.discountType,
        discountValue: input.discountValue,
        minOrderAmount: input.minOrderAmount ?? 0,
        maxDiscount: input.maxDiscount ?? null,
        usageLimit: input.usageLimit ?? null,
        active: input.active ?? true,
        expiresAt: input.expiresAt ? new Date(input.expiresAt) : null,
      },
    });
    return { status: "created" as const, coupon: serializeCoupon(coupon) };
  } catch (error) {
    if (typeof error === "object" && error && "code" in error && (error as { code?: string }).code === "P2002") {
      return { status: "conflict" as const, message: "Coupon code already exists" };
    }
    throw error;
  }
};

export const updateCouponRecord = async (id: string, input: CouponUpdateInput) => {
  const existing = await prisma.coupon.findUnique({ where: { id } });
  if (!existing) return { status: "not_found" as const };

  const effectiveType = input.discountType ?? existing.discountType;
  const effectiveValue = input.discountValue ?? Number(existing.discountValue);
  if (effectiveType === "PERCENTAGE" && effectiveValue > 100) {
    return {
      status: "invalid" as const,
      message: "Percentage discount cannot exceed 100%",
    };
  }

  try {
    const coupon = await prisma.coupon.update({
      where: { id },
      data: {
        ...(input.code !== undefined ? { code: input.code } : {}),
        ...(input.description !== undefined ? { description: input.description } : {}),
        ...(input.discountType !== undefined ? { discountType: input.discountType } : {}),
        ...(input.discountValue !== undefined ? { discountValue: input.discountValue } : {}),
        ...(input.minOrderAmount !== undefined ? { minOrderAmount: input.minOrderAmount } : {}),
        ...(input.maxDiscount !== undefined ? { maxDiscount: input.maxDiscount } : {}),
        ...(input.usageLimit !== undefined ? { usageLimit: input.usageLimit } : {}),
        ...(input.active !== undefined ? { active: input.active } : {}),
        ...(input.expiresAt !== undefined
          ? { expiresAt: input.expiresAt ? new Date(input.expiresAt) : null }
          : {}),
      },
    });
    return { status: "updated" as const, coupon: serializeCoupon(coupon) };
  } catch (error) {
    if (typeof error === "object" && error && "code" in error && (error as { code?: string }).code === "P2002") {
      return { status: "conflict" as const, message: "Coupon code already exists" };
    }
    throw error;
  }
};

export const deleteCouponRecord = async (id: string) => {
  const existing = await prisma.coupon.findUnique({ where: { id } });
  if (!existing) return { status: "not_found" as const };
  await prisma.coupon.delete({ where: { id } });
  return { status: "deleted" as const };
};
