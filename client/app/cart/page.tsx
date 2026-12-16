"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { CartPageSkeleton, Skeleton } from "@/components/page-skeletons";
import { useCart } from "@/context/cart-context";
import { useToast } from "@/context/toast-context";
import { ApiError, apiRequest } from "@/lib/api";
import { Product } from "@/lib/types";

export default function CartPage() {
  const {
    items,
    loading: cartLoading,
    updateQuantity,
    removeItem,
    clearCart,
  } = useCart();
  const { showToast } = useToast();

  const [productMap, setProductMap] = useState<Record<string, Product>>({});
  const [busyId, setBusyId] = useState<string | null>(null);
  const [confirmClear, setConfirmClear] = useState(false);

  useEffect(() => {
    const loadDetails = async () => {
      const missing = items.filter((item) => !productMap[item.productId]);
      if (missing.length === 0) return;

      const results = await Promise.allSettled(
        missing.map((item) => apiRequest<Product>(`/products/${item.productId}`)),
      );

      const next: Record<string, Product> = {};
      results.forEach((result) => {
        if (result.status === "fulfilled") {
          next[result.value.id] = result.value;
        }
      });

      if (Object.keys(next).length > 0) {
        setProductMap((prev) => ({ ...prev, ...next }));
      }
    };

    void loadDetails();
  }, [items, productMap]);

  const subtotal = items.reduce((sum, item) => {
    const product = productMap[item.productId];
    return sum + (product ? Number(product.price) * item.quantity : 0);
  }, 0);

  const handleQty = async (productId: string, nextQty: number) => {
    setBusyId(productId);
    try {
      if (nextQty <= 0) {
        await removeItem(productId);
        showToast("Item removed from bag", "info");
      } else {
        await updateQuantity(productId, nextQty);
      }
    } catch (error) {
      showToast(
        error instanceof ApiError ? error.message : "Failed to update bag",
        "error",
      );
    } finally {
      setBusyId(null);
    }
  };

  if (cartLoading && items.length === 0) {
    return <CartPageSkeleton />;
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6">
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="font-mono text-xs text-amber-400 mb-1">
            01 · SHOPPING BAG
          </p>
          <h1 className="text-3xl font-bold text-white">Your Bag</h1>
        </div>

        {items.length > 0 && (
          <button
            onClick={() => setConfirmClear(true)}
            className="rounded-xl border border-rose-500/35 bg-rose-500/10 px-4 py-2 font-mono text-xs text-rose-300 hover:bg-rose-500/20 cursor-pointer"
          >
            CLEAR BAG
          </button>
        )}
      </div>

      {items.length === 0 ? (
        <div className="card-surface rounded-2xl p-12 text-center">
          <p className="font-mono text-sm text-slate-400 mb-5">
            YOUR BAG IS CURRENTLY EMPTY
          </p>
          <Link
            href="/"
            className="inline-block rounded-xl border border-amber-500/40 bg-amber-500/15 px-5 py-2.5 font-mono text-xs text-amber-200 hover:bg-amber-500/25"
          >
            BROWSE CATALOG →
          </Link>
        </div>
      ) : (
        <div className="grid gap-8 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-8">
            {items.map((item) => {
              const product = productMap[item.productId];
              const price = product ? Number(product.price) : 0;

              return (
                <div
                  key={item.productId}
                  className="card-surface flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-2xl p-5"
                >
                  <div className="flex items-center gap-4">
                    {!product ? (
                      <Skeleton className="h-16 w-16 shrink-0 rounded-xl" />
                    ) : (
                      product.imageUrl && (
                        <Link
                          href={`/products/${item.productId}`}
                          className="relative h-16 w-16 shrink-0 overflow-hidden rounded-xl border border-white/10 bg-[#080a10]"
                        >
                          <Image
                            src={product.imageUrl}
                            alt={product.name}
                            fill
                            unoptimized
                            className="object-cover"
                          />
                        </Link>
                      )
                    )}
                    <div>
                      {!product ? (
                        <div className="space-y-2">
                          <Skeleton className="h-3 w-20" />
                          <Skeleton className="h-5 w-40" />
                          <Skeleton className="h-3.5 w-24" />
                        </div>
                      ) : (
                        <>
                          <div className="font-mono text-[11px] text-amber-400 mb-1">
                            {product.sku}
                          </div>
                          <Link
                            href={`/products/${item.productId}`}
                            className="text-lg font-semibold text-white hover:text-amber-300"
                          >
                            {product.name}
                          </Link>
                          <div className="font-mono text-xs text-slate-400 mt-1">
                            ${price.toFixed(2)} each
                          </div>
                        </>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-4">
                    <div className="flex items-center rounded-xl border border-white/10 bg-[#080a10]">
                      <button
                        disabled={busyId === item.productId}
                        onClick={() =>
                          void handleQty(item.productId, item.quantity - 1)
                        }
                        className="px-3 py-1.5 font-mono text-slate-300 hover:text-white cursor-pointer"
                      >
                        -
                      </button>
                      <span className="px-3 font-mono text-sm text-white">
                        {item.quantity}
                      </span>
                      <button
                        disabled={busyId === item.productId}
                        onClick={() =>
                          void handleQty(item.productId, item.quantity + 1)
                        }
                        className="px-3 py-1.5 font-mono text-slate-300 hover:text-white cursor-pointer"
                      >
                        +
                      </button>
                    </div>

                    <div className="w-20 text-right font-mono text-sm font-semibold text-amber-300">
                      ${(price * item.quantity).toFixed(2)}
                    </div>

                    <button
                      disabled={busyId === item.productId}
                      onClick={() => void handleQty(item.productId, 0)}
                      className="font-mono text-xs text-rose-400 hover:text-rose-300 cursor-pointer"
                    >
                      ✕
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="lg:col-span-4">
            <div className="card-surface rounded-2xl p-6 space-y-5">
              <div className="font-mono text-xs text-amber-400">
                ORDER SUMMARY
              </div>

              <div className="space-y-2 border-y border-white/10 py-4 text-sm">
                <div className="flex justify-between text-slate-400">
                  <span>Items</span>
                  <span className="font-mono">{items.length}</span>
                </div>
                <div className="flex justify-between text-slate-400">
                  <span>Shipping</span>
                  <span className="font-mono text-emerald-400">FREE</span>
                </div>
                <div className="flex justify-between text-white font-semibold text-base pt-2 border-t border-white/5">
                  <span>Total</span>
                  <span className="font-mono text-amber-300">
                    ${subtotal.toFixed(2)}
                  </span>
                </div>
              </div>

              <Link
                href="/checkout"
                className="glow-amber block w-full rounded-xl border border-amber-500/45 bg-amber-500/20 py-3 text-center font-mono text-xs font-semibold text-amber-100 hover:bg-amber-500/30"
              >
                PROCEED TO CHECKOUT →
              </Link>
            </div>
          </div>
        </div>
      )}
      <ConfirmDialog
        open={confirmClear}
        title="Clear your shopping bag?"
        description="All reserved items will be removed from your bag and released back to stock."
        confirmLabel="CLEAR BAG"
        onCancel={() => setConfirmClear(false)}
        onConfirm={() => {
          setConfirmClear(false);
          void clearCart();
        }}
      />
    </div>
  );
}
