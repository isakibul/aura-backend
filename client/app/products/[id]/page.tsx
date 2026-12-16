"use client";

import Image from "next/image";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { ProductDetailsSkeleton } from "@/components/page-skeletons";
import { useCart } from "@/context/cart-context";
import { useToast } from "@/context/toast-context";
import { ApiError, apiRequest } from "@/lib/api";
import { Product } from "@/lib/types";

export default function ProductDetailsPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const { addToCart } = useCart();
  const { showToast } = useToast();

  const [product, setProduct] = useState<Product | null>(null);
  const [loading, setLoading] = useState(true);
  const [quantity, setQuantity] = useState(1);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const res = await apiRequest<Product>(`/products/${params.id}`);
        setProduct(res);
      } catch (error) {
        showToast(
          error instanceof ApiError ? error.message : "Product not found",
          "error",
        );
      } finally {
        setLoading(false);
      }
    };

    if (!params.id) return;
    const timer = setTimeout(() => void load(), 0);
    return () => clearTimeout(timer);
  }, [params.id, showToast]);

  const handleAdd = async (goToCart = false) => {
    if (!product?.inventoryId) {
      showToast("Inventory is not available for this item", "error");
      return;
    }

    setSubmitting(true);
    try {
      await addToCart(product.id, product.inventoryId, quantity);
      showToast(`Added ${quantity} × ${product.name} to your bag`, "success");
      if (goToCart) {
        router.push("/cart");
      }
    } catch (error) {
      showToast(
        error instanceof ApiError ? error.message : "Failed to add to bag",
        "error",
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return <ProductDetailsSkeleton />;
  }

  if (!product) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-16 text-center sm:px-6">
        <p className="font-mono text-sm text-slate-400 mb-4">
          PRODUCT NOT FOUND
        </p>
        <Link
          href="/"
          className="inline-block rounded-xl border border-amber-500/40 bg-amber-500/15 px-5 py-2.5 font-mono text-xs text-amber-200"
        >
          ← BACK TO SHOP
        </Link>
      </div>
    );
  }

  const stock = product.stock ?? 0;

  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6">
      <Link
        href="/"
        className="inline-flex items-center gap-2 font-mono text-xs text-slate-400 hover:text-amber-300 mb-6"
      >
        ← SHOP / {product.name.toUpperCase()}
      </Link>

      <div className="card-surface rounded-2xl p-6 sm:p-8 space-y-8">
        {product.imageUrl && (
          <div className="relative h-72 sm:h-96 w-full overflow-hidden rounded-xl border border-white/10 bg-[#080a10]">
            <Image
              src={product.imageUrl}
              alt={product.name}
              fill
              unoptimized
              className="object-cover"
            />
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className="rounded border border-amber-500/30 bg-amber-500/10 px-2.5 py-1 font-mono text-xs text-amber-300">
            SKU: {product.sku}
          </span>
          <span
            className={`rounded-full border px-3 py-1 font-mono text-xs ${
              stock > 0
                ? "border-emerald-500/35 bg-emerald-500/10 text-emerald-300"
                : "border-rose-500/35 bg-rose-500/10 text-rose-300"
            }`}
          >
            {stock > 0 ? `${stock} UNITS IN STOCK` : "OUT OF STOCK"}
          </span>
        </div>

        <div>
          <h1 className="text-3xl font-bold text-white mb-3">{product.name}</h1>
          <p className="text-slate-400 leading-relaxed">
            {product.description || "Precision-crafted essential ready to ship."}
          </p>
        </div>

        <div className="grid gap-3 sm:grid-cols-3 border-y border-white/10 py-5 font-mono text-xs text-slate-400">
          <div className="rounded-xl border border-white/5 bg-[#080a10] p-3">
            <div className="text-amber-400 mb-1">DISPATCH</div>
            <div>Ships within 24 hours</div>
          </div>
          <div className="rounded-xl border border-white/5 bg-[#080a10] p-3">
            <div className="text-amber-400 mb-1">SHIPPING</div>
            <div>Free express over $99</div>
          </div>
          <div className="rounded-xl border border-white/5 bg-[#080a10] p-3">
            <div className="text-amber-400 mb-1">RETURNS</div>
            <div>30-day hassle-free</div>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6">
          <div>
            <div className="font-mono text-xs text-slate-500 mb-1">PRICE</div>
            <div className="font-mono text-3xl font-bold text-amber-300">
              ${Number(product.price).toFixed(2)}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center rounded-xl border border-white/10 bg-[#080a10]">
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                className="px-3.5 py-2.5 font-mono text-slate-300 hover:text-white cursor-pointer"
              >
                -
              </button>
              <span className="px-4 font-mono text-sm text-white">
                {quantity}
              </span>
              <button
                type="button"
                onClick={() =>
                  setQuantity((q) => (stock > 0 ? Math.min(stock, q + 1) : q + 1))
                }
                className="px-3.5 py-2.5 font-mono text-slate-300 hover:text-white cursor-pointer"
              >
                +
              </button>
            </div>

            <button
              onClick={() => void handleAdd(false)}
              disabled={submitting || stock <= 0 || !product.inventoryId}
              className="rounded-xl border border-amber-500/45 bg-amber-500/15 px-5 py-2.5 font-mono text-xs font-semibold text-amber-100 hover:bg-amber-500/25 disabled:opacity-40 cursor-pointer"
            >
              {submitting ? "ADDING..." : "+ ADD TO BAG"}
            </button>

            <button
              onClick={() => void handleAdd(true)}
              disabled={submitting || stock <= 0 || !product.inventoryId}
              className="glow-amber rounded-xl border border-amber-400/60 bg-gradient-to-r from-amber-500/30 to-rose-500/25 px-5 py-2.5 font-mono text-xs font-semibold text-white hover:from-amber-500/40 hover:to-rose-500/35 disabled:opacity-40 cursor-pointer"
            >
              BUY NOW →
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
