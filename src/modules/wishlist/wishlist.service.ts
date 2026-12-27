import { prisma } from "@/lib/prisma";
import { serializeProduct } from "@/modules/product/product.service";

export const listUserWishlist = async (userId: string) => {
  const items = await prisma.wishlistItem.findMany({
    where: {
      userId,
      product: { status: "PUBLISHED" },
    },
    include: {
      product: {
        include: { category: true },
      },
    },
    orderBy: { createdAt: "desc" },
  });

  return items.map((item) => ({
    id: item.id,
    productId: item.productId,
    createdAt: item.createdAt,
    product: serializeProduct(item.product),
  }));
};

export const toggleWishlistProduct = async (userId: string, productId: string) => {
  const existing = await prisma.wishlistItem.findUnique({
    where: { userId_productId: { userId, productId } },
  });

  if (existing) {
    await prisma.wishlistItem.delete({ where: { id: existing.id } });
    return { status: "removed" as const, wishlisted: false };
  }

  const product = await prisma.product.findFirst({
    where: { id: productId, status: "PUBLISHED" },
    select: { id: true },
  });
  if (!product) return { status: "not_found" as const };

  await prisma.wishlistItem.create({
    data: { userId, productId },
  });
  return { status: "added" as const, wishlisted: true };
};

export const removeWishlistProduct = async (userId: string, productId: string) => {
  await prisma.wishlistItem.deleteMany({
    where: { userId, productId },
  });
  return { status: "removed" as const };
};
