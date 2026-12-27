import { slugify } from "@/lib/audit";
import { prisma } from "@/lib/prisma";
import type { CategoryCreateInput, CategoryUpdateInput } from "./category.schema";

export const listCategories = async () => {
  const categories = await prisma.category.findMany({
    orderBy: { name: "asc" },
    include: {
      _count: {
        select: {
          products: { where: { status: "PUBLISHED" } },
        },
      },
    },
  });

  return categories.map((cat) => ({
    id: cat.id,
    name: cat.name,
    slug: cat.slug,
    description: cat.description,
    productCount: cat._count.products,
    createdAt: cat.createdAt,
    updatedAt: cat.updatedAt,
  }));
};

export const createCategoryRecord = async (input: CategoryCreateInput) => {
  const slug = slugify(input.slug || input.name);
  try {
    const category = await prisma.category.create({
      data: {
        name: input.name,
        slug,
        description: input.description ?? null,
      },
    });
    return { status: "created" as const, category };
  } catch (error) {
    if (typeof error === "object" && error && "code" in error && (error as { code?: string }).code === "P2002") {
      return { status: "conflict" as const, message: "Category name or slug already exists" };
    }
    throw error;
  }
};

export const updateCategoryRecord = async (id: string, input: CategoryUpdateInput) => {
  const existing = await prisma.category.findUnique({ where: { id } });
  if (!existing) return { status: "not_found" as const };

  try {
    const category = await prisma.category.update({
      where: { id },
      data: {
        ...(input.name !== undefined ? { name: input.name } : {}),
        ...(input.slug !== undefined
          ? { slug: slugify(input.slug) }
          : input.name !== undefined
            ? { slug: slugify(input.name) }
            : {}),
        ...(input.description !== undefined ? { description: input.description } : {}),
      },
    });
    return { status: "updated" as const, category };
  } catch (error) {
    if (typeof error === "object" && error && "code" in error && (error as { code?: string }).code === "P2002") {
      return { status: "conflict" as const, message: "Category name or slug already exists" };
    }
    throw error;
  }
};

export const deleteCategoryRecord = async (
  id: string,
  reassignToId?: string | null,
) => {
  const existing = await prisma.category.findUnique({ where: { id } });
  if (!existing) return { status: "not_found" as const };

  if (reassignToId) {
    if (reassignToId === id) {
      return {
        status: "invalid_reassign" as const,
        message: "Cannot reassign products to the category being deleted",
      };
    }

    const target = await prisma.category.findUnique({
      where: { id: reassignToId },
    });
    if (!target) {
      return {
        status: "invalid_reassign" as const,
        message: "Target category for reassignment not found",
      };
    }

    await prisma.$transaction(async (tx) => {
      await tx.product.updateMany({
        where: { categoryId: id },
        data: { categoryId: reassignToId },
      });
      await tx.category.delete({ where: { id } });
    });

    return { status: "deleted" as const, reassignedTo: target.name };
  }

  await prisma.category.delete({ where: { id } });
  return { status: "deleted" as const };
};
