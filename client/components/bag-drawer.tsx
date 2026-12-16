"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useCart } from "@/context/cart-context";
import { useToast } from "@/context/toast-context";
import { ApiError, apiRequest } from "@/lib/api";
import { Product } from "@/lib/types";

export function BagDrawer() {
  const {
    items,
    itemCount,
    drawerOpen,
    closeDrawer,
    updateQuantity,
    removeItem,
    clearCart,
  } = useCart();
  const { showToast } = useToast();

  const [productMap, setProductMap] = useState<Record<string, Product>>({});
  const [busyId, setBusyId] = useState<string | null>(null);

  useEffect(() => {
    if (!drawerOpen || items.length === 0) return;

    let active = true;
    const loadMissing = async () => {
      const missing = items.filter((item) => !productMap[item.productId]);
      if (missing.length === 0) return;

      const results = await Promise.allSettled(
        missing.map((item) => apiRequest<Product>(`/products/${item.productId}`)),
      );
      if (!active) return;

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

    const timer = setTimeout(() => void loadMissing(), 0);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [drawerOpen, items, productMap]);

  if (!drawerOpen) return null;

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

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div
        onClick={closeDrawer}
        className="fixed inset-0 bg-black/70 backdrop-blur-sm"
      />

      <aside className="relative z-10 flex h-full w-full max-w-md flex-col border-l border-white/10 bg-[#090b12] shadow-2xl">
        <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
          <div>
            <div className="font-mono text-[10px] text-amber-400">
              SHOPPING BAG
            </div>
            <h2 className="text-lg font-bold text-white">
              {itemCount} {itemCount === 1 ? "Item" : "Items"}
            </h2>
          </div>

          <button
            onClick={closeDrawer}
            className="rounded-lg border border-white/10 bg-white/5 px-3 py-1.5 font-mono text-xs text-slate-300 hover:text-white cursor-pointer"
          >
            ESC ✕
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-3">
          {items.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center text-center py-12">
              <p className="font-mono text-xs text-slate-400 mb-4">
                YOUR BAG IS EMPTY
              </p>
              <button
                onClick={closeDrawer}
                className="rounded-xl border border-amber-500/40 bg-amber-500/15 px-4 py-2 font-mono text-xs text-amber-200 cursor-pointer"
              >
                CONTINUE SHOPPING
              </button>
            </div>
          ) : (
            items.map((item) => {
              const product = productMap[item.productId];
              const price = product ? Number(product.price) : 0;

              return (
                <div
                  key={item.productId}
                  className="card-surface rounded-xl p-4 space-y-3"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      {product?.imageUrl && (
                        <Link
                          href={`/products/${item.productId}`}
                          onClick={closeDrawer}
                          className="relative h-14 w-14 shrink-0 overflow-hidden rounded-lg border border-white/10 bg-[#07080d]"
                        >
                          <Image
                            src={product.imageUrl}
                            alt={product.name}
                            fill
                            unoptimized
                            className="object-cover"
                          />
                        </Link>
                      )}
                      <div>
                        <div className="font-mono text-[10px] text-amber-400">
                          {product?.sku || item.productId}
                        </div>
                        <Link
                          href={`/products/${item.productId}`}
                          onClick={closeDrawer}
                          className="text-sm font-semibold text-white hover:text-amber-300"
                        >
                          {product?.name || "Loading..."}
                        </Link>
                      </div>
                    </div>
                    <button
                      disabled={busyId === item.productId}
                      onClick={() => void handleQty(item.productId, 0)}
                      className="font-mono text-xs text-rose-400 hover:text-rose-300 cursor-pointer"
                    >
                      ✕
                    </button>
                  </div>

                  <div className="flex items-center justify-between">
                    <div className="flex items-center rounded-lg border border-white/10 bg-[#07080d]">
                      <button
                        disabled={busyId === item.productId}
                        onClick={() =>
                          void handleQty(item.productId, item.quantity - 1)
                        }
                        className="px-2.5 py-1 font-mono text-xs text-slate-300 hover:text-white cursor-pointer"
                      >
                        -
                      </button>
                      <span className="px-2.5 font-mono text-xs text-white">
                        {item.quantity}
                      </span>
                      <button
                        disabled={busyId === item.productId}
                        onClick={() =>
                          void handleQty(item.productId, item.quantity + 1)
                        }
                        className="px-2.5 py-1 font-mono text-xs text-slate-300 hover:text-white cursor-pointer"
                      >
                        +
                      </button>
                    </div>

                    <span className="font-mono text-sm font-semibold text-amber-300">
                      ${(price * item.quantity).toFixed(2)}
                    </span>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {items.length > 0 && (
          <div className="border-t border-white/10 bg-[#07080d] p-5 space-y-4">
            <div className="flex items-center justify-between text-sm">
              <span className="text-slate-400">Subtotal</span>
              <span className="font-mono text-lg font-bold text-amber-300">
                ${subtotal.toFixed(2)}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <Link
                href="/cart"
                onClick={closeDrawer}
                className="rounded-xl border border-white/15 bg-white/5 py-2.5 text-center font-mono text-xs text-slate-200 hover:border-white/30"
              >
                VIEW BAG
              </Link>
              <Link
                href="/checkout"
                onClick={closeDrawer}
                className="glow-amber rounded-xl border border-amber-500/45 bg-amber-500/20 py-2.5 text-center font-mono text-xs font-semibold text-amber-100 hover:bg-amber-500/30"
              >
                CHECKOUT →
              </Link>
            </div>

            <button
              onClick={() => void clearCart()}
              className="w-full font-mono text-[11px] text-slate-500 hover:text-rose-400 cursor-pointer"
            >
              CLEAR BAG
            </button>
          </div>
        )}
      </aside>
    </div>
  );
}
