import type { Category, Prisma, Product } from "@prisma/client";
import { slugify } from "@/lib/audit";
import { AuthenticatedUser, isAdmin } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import {
  createInventoryRecord,
  getInventoryQuantity,
} from "@/modules/inventory/inventory.service";
import {
  ProductCreateInput,
  ProductQueryInput,
  ProductUpdateInput,
} from "./product.schema";

type ProductWithRelations = Product & {
  category?: Category | null;
  averageRating?: number;
  reviewCount?: number;
  stock?: number;
};

export const serializeProduct = (product: ProductWithRelations) => {
  const images =
    product.images.length > 0
      ? product.images
      : product.imageUrl
        ? [product.imageUrl]
        : [];
  return {
    ...product,
    imageUrl: images[0] ?? product.imageUrl ?? null,
    images,
    price: Number(product.price),
    compareAtPrice:
      product.compareAtPrice !== null && product.compareAtPrice !== undefined
        ? Number(product.compareAtPrice)
        : null,
  };
};

const normalizeProductImages = (input: {
  imageUrl?: string | null;
  images?: string[];
}) => {
  if (input.images !== undefined) {
    const cleaned = Array.from(
      new Set(input.images.map((url) => url.trim()).filter(Boolean)),
    );
    return {
      images: cleaned,
      imageUrl: cleaned[0] ?? null,
    };
  }

  if (input.imageUrl !== undefined) {
    const cleanedUrl = input.imageUrl?.trim() || null;
    return {
      imageUrl: cleanedUrl,
      images: cleanedUrl ? [cleanedUrl] : [],
    };
  }

  return {};
};

const enrichProductsWithMetrics = async (
  products: (Product & { category: Category | null })[],
) => {
  if (products.length === 0) return [];
  const productIds = products.map((p) => p.id);

  const [reviewStats, inventories] = await Promise.all([
    prisma.review.groupBy({
      by: ["productId"],
      where: { productId: { in: productIds } },
      _avg: { rating: true },
      _count: { rating: true },
    }),
    prisma.inventory.findMany({
      where: { productId: { in: productIds } },
      select: { productId: true, quantity: true },
    }),
  ]);

  const ratingMap = new Map(
    reviewStats.map((r) => [
      r.productId,
      {
        averageRating: r._avg.rating ? Number(r._avg.rating.toFixed(1)) : 0,
        reviewCount: r._count.rating,
      },
    ]),
  );
  const stockMap = new Map(inventories.map((i) => [i.productId, i.quantity]));

  return products.map((product) => {
    const stats = ratingMap.get(product.id);
    return {
      ...product,
      averageRating: stats?.averageRating ?? 0,
      reviewCount: stats?.reviewCount ?? 0,
      stock: stockMap.get(product.id) ?? 0,
    };
  });
};

export const createProductRecord = async (input: ProductCreateInput) => {
  let product;
  const computedSlug = slugify(input.slug || input.name) || input.sku.toLowerCase();

  try {
    product = await prisma.product.create({
      data: {
        ...input,
        slug: computedSlug,
        ...normalizeProductImages(input),
      },
      include: { category: true },
    });
  } catch (error) {
    if (typeof error === "object" && error && "code" in error) {
      const code = (error as { code?: string }).code;
      if (code === "P2002") {
        return {
          status: "conflict" as const,
          message: "Product with the same SKU or slug already exists",
        };
      }
    }

    throw error;
  }

  try {
    const inventoryResult = await createInventoryRecord({
      productId: product.id,
      sku: product.sku,
      quantity: 0,
    });

    if (inventoryResult.status === "conflict") {
      throw new Error(inventoryResult.message);
    }

    const updatedProduct = await prisma.product.update({
      where: { id: product.id },
      data: {
        inventoryId: inventoryResult.inventory.id,
      },
      include: { category: true },
    });

    return {
      status: "created" as const,
      product: updatedProduct,
    };
  } catch (error) {
    await prisma.product.delete({
      where: { id: product.id },
    });

    throw error;
  }
};

export const updateProductRecord = async (
  id: string,
  input: ProductUpdateInput,
) => {
  const product = await prisma.product.findUnique({ where: { id } });

  if (!product) {
    return { status: "not_found" as const };
  }

  const slugUpdate =
    input.slug !== undefined
      ? { slug: input.slug ? slugify(input.slug) : null }
      : {};

  const updatedProduct = await prisma.product.update({
    where: { id },
    data: {
      ...input,
      ...slugUpdate,
      ...normalizeProductImages(input),
    },
    include: { category: true },
  });

  return {
    status: "updated" as const,
    product: updatedProduct,
  };
};

export const deleteProductRecord = async (
  id: string,
  user: AuthenticatedUser,
) => {
  if (!isAdmin(user)) {
    return { status: "forbidden" as const };
  }

  const existingProduct = await prisma.product.findUnique({ where: { id } });

  if (!existingProduct) {
    return { status: "not_found" as const };
  }

  await prisma.$transaction(async (tx) => {
    await tx.product.delete({ where: { id } });
    await tx.inventory.deleteMany({
      where: {
        OR: [
          { productId: id },
          ...(existingProduct.inventoryId
            ? [{ id: existingProduct.inventoryId }]
            : []),
        ],
      },
    });
  });

  return { status: "deleted" as const };
};

export const listProducts = async ({
  page,
  limit,
  status,
  search,
  category,
  brand,
  minPrice,
  maxPrice,
  inStock,
  sort,
}: ProductQueryInput) => {
  let inStockProductIds: string[] | undefined;
  if (inStock) {
    const inStockInv = await prisma.inventory.findMany({
      where: { quantity: { gt: 0 } },
      select: { productId: true },
    });
    inStockProductIds = inStockInv.map((i) => i.productId);
  }

  const where: Prisma.ProductWhereInput = {
    ...(status ? { status } : {}),
    ...(search
      ? {
          OR: [
            { name: { contains: search, mode: "insensitive" } },
            { sku: { contains: search, mode: "insensitive" } },
            { brand: { contains: search, mode: "insensitive" } },
            { description: { contains: search, mode: "insensitive" } },
          ],
        }
      : {}),
    ...(category
      ? {
          OR: [
            { categoryId: category },
            { category: { slug: category } },
          ],
        }
      : {}),
    ...(brand ? { brand: { equals: brand, mode: "insensitive" } } : {}),
    ...(minPrice !== undefined || maxPrice !== undefined
      ? {
          price: {
            ...(minPrice !== undefined ? { gte: minPrice } : {}),
            ...(maxPrice !== undefined ? { lte: maxPrice } : {}),
          },
        }
      : {}),
    ...(inStockProductIds ? { id: { in: inStockProductIds } } : {}),
  };

  const orderBy: Prisma.ProductOrderByWithRelationInput =
    sort === "price_asc"
      ? { price: "asc" }
      : sort === "price_desc"
        ? { price: "desc" }
        : { createdAt: "desc" };

  const [rawProducts, total] = await Promise.all([
    prisma.product.findMany({
      where,
      include: { category: true },
      orderBy,
      skip: (page - 1) * limit,
      take: limit,
    }),
    prisma.product.count({ where }),
  ]);

  const enriched = await enrichProductsWithMetrics(rawProducts);
  if (sort === "rating") {
    enriched.sort((a, b) => b.averageRating - a.averageRating || b.reviewCount - a.reviewCount);
  }

  return {
    products: enriched,
    meta: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  };
};

export const getProductDetailsRecord = async (idOrSlug: string) => {
  let product = await prisma.product.findFirst({
    where: {
      OR: [{ id: idOrSlug }, { slug: idOrSlug }],
    },
    include: { category: true },
  });

  if (!product) {
    return { status: "not_found" as const };
  }

  let inventoryId = product.inventoryId;
  if (inventoryId === null) {
    const inventoryResult = await createInventoryRecord({
      productId: product.id,
      sku: product.sku,
      quantity: 0,
    });

    if (inventoryResult.status === "conflict") {
      throw new Error(inventoryResult.message);
    }

    product = await prisma.product.update({
      where: { id: product.id },
      data: { inventoryId: inventoryResult.inventory.id },
      include: { category: true },
    });
    inventoryId = inventoryResult.inventory.id;
  }

  const [inventory, reviewAgg, relatedRaw] = await Promise.all([
    getInventoryQuantity(inventoryId),
    prisma.review.aggregate({
      where: { productId: product.id },
      _avg: { rating: true },
      _count: { rating: true },
    }),
    prisma.product.findMany({
      where: {
        id: { not: product.id },
        status: "PUBLISHED",
        ...(product.categoryId ? { categoryId: product.categoryId } : {}),
      },
      include: { category: true },
      take: 4,
      orderBy: { createdAt: "desc" },
    }),
  ]);

  let relatedProducts = relatedRaw;
  if (relatedProducts.length < 4) {
    const excludeIds = [product.id, ...relatedProducts.map((p) => p.id)];
    const fallback = await prisma.product.findMany({
      where: { id: { notIn: excludeIds }, status: "PUBLISHED" },
      include: { category: true },
      take: 4 - relatedProducts.length,
      orderBy: { createdAt: "desc" },
    });
    relatedProducts = [...relatedProducts, ...fallback];
  }

  const relatedEnriched = await enrichProductsWithMetrics(relatedProducts);
  const stock = inventory?.quantity ?? 0;

  return {
    status: "found" as const,
    product: {
      ...product,
      averageRating: reviewAgg._avg.rating
        ? Number(reviewAgg._avg.rating.toFixed(1))
        : 0,
      reviewCount: reviewAgg._count.rating,
    },
    relatedProducts: relatedEnriched.map(serializeProduct),
    stock,
    stockStatus: stock > 0 ? "In stock" : "Out of stock",
  };
};
