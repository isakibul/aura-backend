"use client";

import { useSession } from "next-auth/react";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { OrdersRowsSkeleton } from "@/components/page-skeletons";
import { useToast } from "@/context/toast-context";
import { ApiError, apiRequest } from "@/lib/api";
import { Order, OrderStatus, PaginationMeta } from "@/lib/types";

const statusStyle: Record<string, string> = {
  PENDING: "border-amber-500/35 bg-amber-500/10 text-amber-300",
  CONFIRMED: "border-sky-500/35 bg-sky-500/10 text-sky-300",
  SHIPPED: "border-indigo-500/35 bg-indigo-500/10 text-indigo-300",
  DELIVERED: "border-emerald-500/35 bg-emerald-500/10 text-emerald-300",
  CANCELLED: "border-rose-500/35 bg-rose-500/10 text-rose-300",
};

const FILTERS: ("ALL" | OrderStatus)[] = [
  "ALL",
  "PENDING",
  "CONFIRMED",
  "SHIPPED",
  "DELIVERED",
  "CANCELLED",
];

export default function OrdersPage() {
  const { data: session, status: sessionStatus } = useSession();
  const authLoading = sessionStatus === "loading";
  const user = !session?.error ? (session?.user ?? null) : null;
  const { showToast } = useToast();

  const [orders, setOrders] = useState<Order[]>([]);
  const [meta, setMeta] = useState<PaginationMeta | null>(null);
  const [page, setPage] = useState(1);
  const [fetched, setFetched] = useState(false);
  const [statusFilter, setStatusFilter] = useState<"ALL" | OrderStatus>("ALL");

  useEffect(() => {
    if (authLoading || !user) return;

    let active = true;
    const load = async () => {
      try {
        const res = await apiRequest<{ data: Order[]; meta?: PaginationMeta }>(
          `/orders?page=${page}&limit=10`,
          {
            auth: true,
          },
        );
        if (active) {
          setOrders(res.data || []);
          setMeta(res.meta || null);
        }
      } catch (error) {
        if (active) {
          showToast(
            error instanceof ApiError ? error.message : "Failed to load orders",
            "error",
          );
        }
      } finally {
        if (active) setFetched(true);
      }
    };

    const timer = setTimeout(() => void load(), 0);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [user, authLoading, page, showToast]);

  const loading = authLoading || (Boolean(user) && !fetched);

  const filteredOrders = useMemo(
    () =>
      statusFilter === "ALL"
        ? orders
        : orders.filter((order) => order.status === statusFilter),
    [orders, statusFilter],
  );

  if (!authLoading && !user) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-16 text-center sm:px-6">
        <p className="font-mono text-sm text-slate-400 mb-4">
          SIGN IN TO VIEW YOUR ORDERS
        </p>
        <Link
          href="/login"
          className="inline-block rounded-xl border border-amber-500/40 bg-amber-500/15 px-5 py-2.5 font-mono text-xs text-amber-200"
        >
          SIGN IN
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6">
      <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="font-mono text-xs text-amber-400 mb-1">
            02 · ORDER HISTORY
          </p>
          <h1 className="text-3xl font-bold text-white">My Orders</h1>
        </div>

        <div className="flex flex-wrap gap-1.5 font-mono text-[11px]">
          {FILTERS.map((status) => (
            <button
              key={status}
              onClick={() => setStatusFilter(status)}
              className={`rounded-lg border px-3 py-1.5 cursor-pointer transition-colors ${
                statusFilter === status
                  ? "border-amber-500/45 bg-amber-500/20 text-amber-200"
                  : "border-white/10 bg-white/5 text-slate-400 hover:text-white"
              }`}
            >
              {status}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <OrdersRowsSkeleton count={4} />
      ) : filteredOrders.length === 0 ? (
        <div className="card-surface rounded-2xl p-12 text-center">
          <p className="font-mono text-sm text-slate-400 mb-4">
            {statusFilter === "ALL"
              ? "NO ORDERS FOUND"
              : `NO ${statusFilter} ORDERS`}
          </p>
          <Link
            href="/"
            className="inline-block rounded-xl border border-amber-500/40 bg-amber-500/15 px-5 py-2.5 font-mono text-xs text-amber-200"
          >
            START SHOPPING →
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredOrders.map((order) => (
            <Link
              key={order.id}
              href={`/orders/${order.id}`}
              className="card-surface flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-2xl p-5 transition-all"
            >
              <div>
                <div className="font-mono text-xs text-amber-400 mb-1">
                  ORDER · {order.id}
                </div>
                <div className="text-sm text-slate-300">
                  {order.orderItems?.length || 0} item(s) •{" "}
                  {new Date(order.createdAt).toLocaleString()}
                </div>
              </div>

              <div className="flex items-center gap-3">
                <span className="rounded-full border border-white/10 bg-white/5 px-2.5 py-1 font-mono text-[10px] text-slate-300">
                  COD
                </span>
                <span
                  className={`rounded-full border px-3 py-1 font-mono text-[11px] ${
                    statusStyle[order.status] || "border-white/15 text-slate-300"
                  }`}
                >
                  {order.status}
                </span>
                <span className="font-mono text-lg font-bold text-white">
                  ${Number(order.grandTotal).toFixed(2)}
                </span>
              </div>
            </Link>
          ))}
        </div>
      )}

      {meta && meta.totalPages > 1 && (
        <div className="mt-8 flex items-center justify-center gap-3 font-mono text-xs">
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
    </div>
  );
}
