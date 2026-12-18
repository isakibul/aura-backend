import type { Product } from "@prisma/client";
import { AuthenticatedUser, isAdmin } from "@/lib/auth";

export const serializeProduct = (product: Product) => {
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

export const createProductRecord = async (input: ProductCreateInput) => {
  let product;

  try {
    product = await prisma.product.create({
      data: {
        ...input,
        ...normalizeProductImages(input),
      },
    });
  } catch (error) {
    if (typeof error === "object" && error && "code" in error) {
      const code = (error as { code?: string }).code;
      if (code === "P2002") {
        return {
          status: "conflict" as const,
          message: "Product with the same SKU already exists",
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

  const updatedProduct = await prisma.product.update({
    where: { id },
    data: {
      ...input,
      ...normalizeProductImages(input),
    },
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

  await prisma.product.delete({ where: { id } });

  return { status: "deleted" as const };
};

export const listProducts = async ({
  page,
  limit,
  status,
  search,
}: ProductQueryInput) => {
  const where = {
    ...(status ? { status } : {}),
    ...(search
      ? {
          OR: [
            { name: { contains: search, mode: "insensitive" as const } },
            { sku: { contains: search, mode: "insensitive" as const } },
          ],
        }
      : {}),
  };

  const [products, total] = await Promise.all([
    prisma.product.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * limit,
      take: limit,
    }),
    prisma.product.count({ where }),
  ]);

  return {
    products,
    meta: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  };
};

export const getProductDetailsRecord = async (id: string) => {
  let product = await prisma.product.findUnique({ where: { id } });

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
    });
    inventoryId = inventoryResult.inventory.id;
  }

  const inventory = await getInventoryQuantity(inventoryId);
  const stock = inventory?.quantity ?? 0;

  return {
    status: "found" as const,
    product,
    stock,
    stockStatus: stock > 0 ? "In stock" : "Out of stock",
  };
};
