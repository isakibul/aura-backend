import { AuthenticatedUser, isAdmin } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import type { ReviewUpsertInput } from "./review.schema";

const resolveProductId = async (idOrSlug: string) => {
  const product = await prisma.product.findFirst({
    where: {
      status: "PUBLISHED",
      OR: [{ id: idOrSlug }, { slug: idOrSlug }],
    },
    select: { id: true },
  });
  return product?.id ?? null;
};

export const listProductReviews = async (idOrSlug: string) => {
  const productId = await resolveProductId(idOrSlug);
  if (!productId) return null;

  const reviews = await prisma.review.findMany({
    where: { productId },
    orderBy: { createdAt: "desc" },
  });

  const count = reviews.length;
  const average =
    count > 0
      ? Number(
          (reviews.reduce((sum, r) => sum + r.rating, 0) / count).toFixed(1),
        )
      : 0;

  const distribution = [5, 4, 3, 2, 1].map((star) => ({
    star,
    count: reviews.filter((r) => r.rating === star).length,
  }));

  return {
    data: reviews,
    summary: { average, count, distribution },
  };
};

export const hasPurchasedProduct = async (userId: string, productId: string) => {
  const order = await prisma.order.findFirst({
    where: {
      userId,
      status: { not: "CANCELLED" },
      orderItems: { some: { productId } },
    },
    select: { id: true },
  });
  return Boolean(order);
};

export const checkReviewEligibility = async (
  idOrSlug: string,
  userId: string,
) => {
  const productId = await resolveProductId(idOrSlug);
  if (!productId) return null;
  const canReview = await hasPurchasedProduct(userId, productId);
  return { canReview };
};

export const upsertProductReview = async (
  idOrSlug: string,
  user: AuthenticatedUser,
  input: ReviewUpsertInput,
) => {
  const productId = await resolveProductId(idOrSlug);
  if (!productId) return { status: "not_found" as const };

  const purchased = await hasPurchasedProduct(user.id, productId);
  if (!purchased) {
    return { status: "not_purchased" as const };
  }

  const review = await prisma.review.upsert({
    where: {
      productId_userId: { productId, userId: user.id },
    },
    update: {
      rating: input.rating,
      title: input.title ?? null,
      comment: input.comment ?? null,
      userName: user.name,
      verifiedPurchase: true,
    },
    create: {
      productId,
      userId: user.id,
      userName: user.name,
      rating: input.rating,
      title: input.title ?? null,
      comment: input.comment ?? null,
      verifiedPurchase: true,
    },
  });

  return { status: "saved" as const, review };
};

export const deleteReviewRecord = async (id: string, user: AuthenticatedUser) => {
  const review = await prisma.review.findUnique({ where: { id } });
  if (!review) return { status: "not_found" as const };
  if (!isAdmin(user) && review.userId !== user.id) {
    return { status: "forbidden" as const };
  }
  await prisma.review.delete({ where: { id } });
  return { status: "deleted" as const };
};
