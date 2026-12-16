"use client";

import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { HomeCatalogSkeleton } from "@/components/page-skeletons";
import { useCart } from "@/context/cart-context";
import { useToast } from "@/context/toast-context";
import { ApiError, apiRequest } from "@/lib/api";
import { PaginationMeta, Product } from "@/lib/types";

type SortMode = "newest" | "price_asc" | "price_desc";

export default function HomePage() {
  const { addToCart, openDrawer } = useCart();
  const { showToast } = useToast();

  const [products, setProducts] = useState<Product[]>([]);
  const [meta, setMeta] = useState<PaginationMeta | null>(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState<SortMode>("newest");
  const [page, setPage] = useState(1);
  const [addingId, setAddingId] = useState<string | null>(null);

  const loadProducts = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        page: String(page),
        limit: "9",
        status: "PUBLISHED",
      });
      if (search.trim()) {
        params.set("search", search.trim());
      }

      const res = await apiRequest<{ data: Product[]; meta?: PaginationMeta }>(
        `/products?${params.toString()}`,
      );
      setProducts(res.data || []);
      setMeta(res.meta || null);
    } catch (error) {
      const message =
        error instanceof ApiError ? error.message : "Failed to load products";
      showToast(message, "error");
    } finally {
      setLoading(false);
    }
  }, [page, search, showToast]);

  useEffect(() => {
    const timer = setTimeout(() => void loadProducts(), 0);
    return () => clearTimeout(timer);
  }, [loadProducts]);

  const sortedProducts = useMemo(() => {
    const copy = [...products];
    if (sort === "price_asc") {
      copy.sort((a, b) => Number(a.price) - Number(b.price));
    } else if (sort === "price_desc") {
      copy.sort((a, b) => Number(b.price) - Number(a.price));
    }
    return copy;
  }, [products, sort]);

  const handleQuickAdd = async (product: Product) => {
    if (!product.inventoryId) {
      showToast("Inventory is not linked for this product", "error");
      return;
    }

    setAddingId(product.id);
    try {
      await addToCart(product.id, product.inventoryId, 1);
      showToast(`${product.name} added to your bag`, "success");
      openDrawer();
    } catch (error) {
      showToast(
        error instanceof ApiError ? error.message : "Failed to add to bag",
        "error",
      );
    } finally {
      setAddingId(null);
    }
  };

  return (
    <div>
      {/* Hero Section */}
      <section className="mx-auto max-w-7xl px-4 pt-12 pb-16 sm:px-6 lg:pt-16 lg:pb-20">
        <div className="grid items-center gap-10 lg:grid-cols-12">
          <div className="lg:col-span-7 space-y-6">
            <div className="inline-flex items-center gap-2 rounded-full border border-amber-500/30 bg-amber-500/10 px-3 py-1 font-mono text-xs text-amber-300">
              <span className="h-1.5 w-1.5 rounded-full bg-amber-400 animate-pulse" />
              NEW SEASON · CURATED COLLECTION
            </div>

            <h1 className="text-4xl font-bold tracking-tight text-white sm:text-6xl leading-[1.08]">
              <span className="block text-slate-200 font-medium text-2xl sm:text-3xl mb-2">
                Precision-Crafted
              </span>
              <span className="bg-gradient-to-r from-amber-400 via-orange-400 to-rose-400 bg-clip-text text-transparent">
                Tech &amp; Gear
              </span>{" "}
              <span className="block">Built to Last</span>
            </h1>

            <p className="max-w-xl text-base text-slate-400 leading-relaxed">
              Explore modern desk hardware, audio gear, and everyday carry
              essentials. Real-time stock availability, instant bag reservation,
              and fast tracked delivery.
            </p>

            <div className="pt-2">
              <button
                type="button"
                onClick={() =>
                  document
                    .getElementById("catalog")
                    ?.scrollIntoView({ behavior: "smooth" })
                }
                className="glow-amber group inline-flex items-center gap-3.5 rounded-full border border-amber-500/45 bg-amber-500/10 px-5 py-3 text-sm font-medium text-amber-100 hover:bg-amber-500/20 hover:border-amber-400/70 transition-all cursor-pointer"
              >
                <span className="flex h-6 w-4 items-start justify-center rounded-full border border-amber-400/60 p-1">
                  <span className="h-1.5 w-0.5 rounded-full bg-amber-300 animate-bounce" />
                </span>
                <span>Shop Collection</span>
                <svg
                  className="h-4 w-4 text-amber-300 transition-transform duration-300 group-hover:translate-y-0.5"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M12 5v14" />
                  <path d="m19 12-7 7-7-7" />
                </svg>
              </button>
            </div>
          </div>

          {/* Right-side Brand Editorial Visual */}
          <div className="lg:col-span-5 flex justify-center lg:justify-end">
            <div className="card-surface relative w-full max-w-[350px] overflow-hidden rounded-3xl p-2.5 glow-amber">
              <div className="relative aspect-[3/4] w-full overflow-hidden rounded-2xl border border-white/10 bg-[#080a10]">
                <Image
                  src="/hero-brand.jpg"
                  alt="Nexa Store curated dark tech and desk essentials collection"
                  fill
                  priority
                  unoptimized
                  className="object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#090b13]/80 via-transparent to-transparent" />

                <div className="absolute bottom-4 left-4 right-4 flex items-end justify-between gap-3">
                  <div>
                    <div className="text-base font-semibold text-white">
                      Nexa Workspace Ecosystem
                    </div>
                    <div className="font-mono text-[11px] text-slate-300/85">
                      Precision Hardware • Everyday Carry
                    </div>
                  </div>
                  <a
                    href="#catalog"
                    className="shrink-0 rounded-xl border border-amber-400/45 bg-amber-500/20 px-3 py-1.5 font-mono text-[10px] font-semibold text-amber-200 backdrop-blur-md hover:bg-amber-500/30 transition-colors"
                  >
                    EXPLORE ↓
                  </a>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Storefront Perks Strip */}
      <div className="border-y border-white/10 bg-[#0a0c14]/90 py-3 overflow-hidden">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 font-mono text-[11px] tracking-widest text-slate-400 sm:px-6">
          <span className="flex items-center gap-2">
            <span className="h-1.5 w-1.5 rounded-full bg-amber-400" />
            EXPRESS SHIPPING
          </span>
          <span className="flex items-center gap-2">
            <span className="h-1.5 w-1.5 rounded-full bg-rose-400" />
            LIVE STOCK GUARANTEE
          </span>
          <span className="flex items-center gap-2">
            <span className="h-1.5 w-1.5 rounded-full bg-amber-400" />
            30-DAY RETURNS
          </span>
          <span className="flex items-center gap-2">
            <span className="h-1.5 w-1.5 rounded-full bg-orange-400" />
            ORDER TRACKING
          </span>
          <span className="flex items-center gap-2">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
            SECURE CHECKOUT
          </span>
        </div>
      </div>

      {/* Catalog Section */}
      <section id="catalog" className="mx-auto max-w-7xl px-4 py-14 sm:px-6">
        <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between mb-10">
          <div>
            <p className="font-mono text-xs uppercase tracking-widest text-amber-400 mb-2">
              01 · SHOP ALL
            </p>
            <h2 className="text-3xl font-bold text-white">
              Featured Products
            </h2>
          </div>

          <div className="flex flex-col sm:flex-row gap-2.5 w-full md:w-auto">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                setPage(1);
                void loadProducts();
              }}
              className="flex gap-2"
            >
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search products or SKU..."
                className="w-full sm:w-60 rounded-xl border border-white/10 bg-[#0d1018] px-4 py-2 text-sm text-white placeholder:text-slate-500 focus:border-amber-400/50 focus:outline-none"
              />
              <button
                type="submit"
                className="rounded-xl border border-amber-500/40 bg-amber-500/15 px-4 py-2 font-mono text-xs text-amber-200 hover:bg-amber-500/25 cursor-pointer"
              >
                SEARCH
              </button>
            </form>

            <select
              value={sort}
              onChange={(e) => setSort(e.target.value as SortMode)}
              className="rounded-xl border border-white/10 bg-[#0d1018] px-3 py-2 font-mono text-xs text-slate-300 focus:border-amber-400/50 focus:outline-none"
            >
              <option value="newest">SORT: NEWEST</option>
              <option value="price_asc">PRICE: LOW → HIGH</option>
              <option value="price_desc">PRICE: HIGH → LOW</option>
            </select>
          </div>
        </div>

        {loading ? (
          <HomeCatalogSkeleton count={6} />
        ) : sortedProducts.length === 0 ? (
          <div className="card-surface rounded-2xl p-12 text-center">
            <p className="font-mono text-sm text-slate-400 mb-3">
              No products matched your search.
            </p>
            {search && (
              <button
                onClick={() => {
                  setSearch("");
                  setPage(1);
                }}
                className="rounded-xl border border-amber-500/40 bg-amber-500/15 px-4 py-2 font-mono text-xs text-amber-200 cursor-pointer"
              >
                CLEAR SEARCH
              </button>
            )}
          </div>
        ) : (
          <div className="grid gap-7 sm:grid-cols-2 lg:grid-cols-3">
            {sortedProducts.map((product) => (
              <article
                key={product.id}
                className="card-surface group flex flex-col overflow-hidden rounded-3xl transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_14px_40px_-14px_rgba(245,158,11,0.3)]"
              >
                {/* Clean Product Photo */}
                <Link
                  href={`/products/${product.id}`}
                  className="relative block aspect-[4/3] w-full overflow-hidden bg-[#080a10]"
                >
                  {product.imageUrl ? (
                    <Image
                      src={product.imageUrl}
                      alt={product.name}
                      fill
                      unoptimized
                      className="object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                  ) : (
                    <div className="flex h-full items-center justify-center font-mono text-xs text-slate-500">
                      {product.sku}
                    </div>
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-[#0d1018]/80 via-transparent to-transparent opacity-60 group-hover:opacity-40 transition-opacity" />

                  <div className="absolute top-3.5 left-3.5">
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/30 bg-[#090b13]/80 px-2.5 py-1 font-mono text-[10px] text-emerald-300 backdrop-blur-md">
                      <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                      In Stock
                    </span>
                  </div>

                  <div className="absolute bottom-3 right-3 opacity-0 translate-y-1 group-hover:opacity-100 group-hover:translate-y-0 transition-all duration-200">
                    <span className="rounded-full border border-white/20 bg-[#090b13]/85 px-3 py-1 font-mono text-[10px] text-white backdrop-blur-md">
                      Quick View →
                    </span>
                  </div>
                </Link>

                {/* Card Body */}
                <div className="flex flex-1 flex-col p-5">
                  <div className="font-mono text-[11px] tracking-wider text-amber-400/80 mb-1">
                    {product.sku}
                  </div>

                  <Link
                    href={`/products/${product.id}`}
                    className="text-lg font-semibold text-white group-hover:text-amber-300 transition-colors leading-snug mb-2"
                  >
                    {product.name}
                  </Link>

                  <p className="text-sm text-slate-400 line-clamp-2 leading-relaxed mb-5 flex-1">
                    {product.description ||
                      "Everyday essential built for performance."}
                  </p>

                  {/* Price + Primary CTA */}
                  <div className="flex items-center justify-between gap-3 pt-4 border-t border-white/10">
                    <div>
                      <div className="font-mono text-xl font-bold text-white">
                        ${Number(product.price).toFixed(2)}
                      </div>
                      <div className="text-[11px] text-slate-500">
                        {Number(product.price) >= 99
                          ? "Free shipping"
                          : "Ships in 24h"}
                      </div>
                    </div>

                    <button
                      onClick={() => void handleQuickAdd(product)}
                      disabled={addingId === product.id || !product.inventoryId}
                      className="rounded-xl border border-amber-500/45 bg-amber-500/15 px-4 py-2.5 text-xs font-semibold text-amber-100 hover:bg-amber-500 hover:text-[#07080d] hover:border-amber-400 disabled:opacity-40 transition-all cursor-pointer"
                    >
                      {addingId === product.id ? "Adding..." : "+ Add to Bag"}
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}

        {meta && meta.totalPages > 1 && (
          <div className="mt-10 flex items-center justify-center gap-3 font-mono text-xs">
            <button
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="rounded-lg border border-white/10 bg-white/5 px-4 py-2 text-slate-300 disabled:opacity-40 cursor-pointer"
            >
              ← PREV
            </button>
            <span className="text-slate-400">
              PAGE {meta.page} / {meta.totalPages}
            </span>
            <button
              disabled={page >= meta.totalPages}
              onClick={() => setPage((p) => p + 1)}
              className="rounded-lg border border-white/10 bg-white/5 px-4 py-2 text-slate-300 disabled:opacity-40 cursor-pointer"
            >
              NEXT →
            </button>
          </div>
        )}
      </section>
    </div>
  );
}
