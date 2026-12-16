"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { OrderDetailsSkeleton } from "@/components/page-skeletons";
import { useCart } from "@/context/cart-context";
import { useToast } from "@/context/toast-context";
import { ApiError, apiRequest } from "@/lib/api";
import { Order, OrderStatus, Product } from "@/lib/types";

const STEPS: OrderStatus[] = ["PENDING", "CONFIRMED", "SHIPPED", "DELIVERED"];

export default function OrderDetailsPage() {
  const params = useParams<{ id: string }>();
  const { addToCart, openDrawer } = useCart();
  const { showToast } = useToast();

  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);
  const [cancelling, setCancelling] = useState(false);
  const [confirmCancel, setConfirmCancel] = useState(false);
  const [reordering, setReordering] = useState(false);
  const [justConfirmed] = useState(() =>
    typeof window !== "undefined"
      ? new URLSearchParams(window.location.search).get("confirmed") === "1"
      : false,
  );

  const loadOrder = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiRequest<Order>(`/orders/${params.id}`, {
        auth: true,
      });
      setOrder(res);
    } catch (error) {
      showToast(
        error instanceof ApiError ? error.message : "Failed to load order",
        "error",
      );
    } finally {
      setLoading(false);
    }
  }, [params.id, showToast]);

  useEffect(() => {
    if (!params.id) return;
    const timer = setTimeout(() => void loadOrder(), 0);
    return () => clearTimeout(timer);
  }, [params.id, loadOrder]);

  const handleCancel = async () => {
    if (!order) return;
    setCancelling(true);
    try {
      const updated = await apiRequest<Order>(`/orders/${order.id}/cancel`, {
        method: "PATCH",
        auth: true,
      });
      setOrder(updated);
      showToast("Order cancelled", "info");
    } catch (error) {
      showToast(
        error instanceof ApiError ? error.message : "Unable to cancel order",
        "error",
      );
    } finally {
      setCancelling(false);
    }
  };

  const handleReorder = async () => {
    if (!order) return;
    setReordering(true);
    try {
      let added = 0;
      for (const item of order.orderItems) {
        const product = await apiRequest<Product>(
          `/products/${item.productId}`,
        ).catch(() => null);
        if (product?.inventoryId) {
          await addToCart(product.id, product.inventoryId, item.quantity);
          added += 1;
        }
      }
      if (added > 0) {
        showToast(`Added ${added} item(s) to your bag`, "success");
        openDrawer();
      } else {
        showToast("Items from this order are currently unavailable", "error");
      }
    } catch (error) {
      showToast(
        error instanceof ApiError ? error.message : "Reorder failed",
        "error",
      );
    } finally {
      setReordering(false);
    }
  };

  if (loading) {
    return <OrderDetailsSkeleton />;
  }

  if (!order) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-16 text-center sm:px-6">
        <p className="font-mono text-sm text-slate-400 mb-4">ORDER NOT FOUND</p>
        <Link
          href="/orders"
          className="inline-block rounded-xl border border-amber-500/40 bg-amber-500/15 px-5 py-2.5 font-mono text-xs text-amber-200"
        >
          ← BACK TO ORDERS
        </Link>
      </div>
    );
  }

  const canCancel = order.status === "PENDING" || order.status === "CONFIRMED";
  const currentStepIndex = STEPS.indexOf(order.status);

  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 space-y-6">
      <Link
        href="/orders"
        className="inline-flex items-center gap-2 font-mono text-xs text-slate-400 hover:text-amber-300"
      >
        ← 02 · BACK TO ORDERS
      </Link>

      {justConfirmed && (
        <div className="rounded-2xl border border-emerald-500/40 bg-emerald-950/40 p-5 flex items-center justify-between gap-4">
          <div>
            <div className="font-mono text-xs text-emerald-400 mb-1">
              ORDER CONFIRMED
            </div>
            <p className="text-sm text-emerald-100">
              Thank you! A confirmation email has been queued for{" "}
              <span className="font-mono">{order.userEmail}</span>.
            </p>
          </div>
        </div>
      )}

      <div className="card-surface rounded-2xl p-6 sm:p-8 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-5">
          <div>
            <div className="font-mono text-xs text-amber-400 mb-1">
              ORDER · {order.id}
            </div>
            <h1 className="text-2xl font-bold text-white">Order Details</h1>
            <p className="font-mono text-xs text-slate-400 mt-1">
              {new Date(order.createdAt).toLocaleString()}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              onClick={() => void handleReorder()}
              disabled={reordering}
              className="rounded-xl border border-amber-500/40 bg-amber-500/15 px-4 py-1.5 font-mono text-xs text-amber-200 hover:bg-amber-500/25 disabled:opacity-40 cursor-pointer"
            >
              {reordering ? "ADDING..." : "REORDER"}
            </button>
            {canCancel && (
              <button
                onClick={() => setConfirmCancel(true)}
                disabled={cancelling}
                className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-1.5 font-mono text-xs text-rose-300 hover:bg-rose-500/20 disabled:opacity-40 cursor-pointer"
              >
                {cancelling ? "CANCELLING..." : "CANCEL ORDER"}
              </button>
            )}
          </div>
        </div>

        {/* Order Status Timeline */}
        {order.status === "CANCELLED" ? (
          <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 font-mono text-xs text-rose-300">
            STATUS: CANCELLED — This order was cancelled.
          </div>
        ) : (
          <div className="grid grid-cols-4 gap-2">
            {STEPS.map((step, idx) => {
              const reached = idx <= currentStepIndex;
              return (
                <div
                  key={step}
                  className={`rounded-xl border px-3 py-2.5 text-center font-mono text-[11px] ${
                    reached
                      ? "border-amber-500/45 bg-amber-500/15 text-amber-200"
                      : "border-white/5 bg-[#080a10] text-slate-500"
                  }`}
                >
                  <div className="text-[10px] opacity-70 mb-0.5">
                    0{idx + 1}
                  </div>
                  <div>{step}</div>
                </div>
              );
            })}
          </div>
        )}

        <div className="space-y-3">
          {order.orderItems.map((item) => (
            <div
              key={item.id}
              className="flex items-center justify-between rounded-xl border border-white/5 bg-[#080a10] px-4 py-3"
            >
              <div>
                <div className="text-sm font-medium text-white">
                  {item.productName}
                </div>
                <div className="font-mono text-xs text-slate-500">
                  {item.sku} • {item.quantity} × ${Number(item.price).toFixed(2)}
                </div>
              </div>
              <div className="font-mono text-sm font-semibold text-amber-300">
                ${Number(item.total).toFixed(2)}
              </div>
            </div>
          ))}
        </div>

        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-6 border-t border-white/10 pt-5">
          {(order.shippingName ||
            order.shippingAddress ||
            order.shippingPhone) && (
            <div className="w-full max-w-sm rounded-xl border border-white/5 bg-[#080a10] p-4 space-y-1.5 text-xs">
              <div className="font-mono text-[10px] text-amber-400">
                SHIPPING SNAPSHOT
              </div>
              {order.shippingName && (
                <div className="text-sm font-medium text-white">
                  {order.shippingName}
                </div>
              )}
              {order.shippingAddress && (
                <div className="text-slate-300">{order.shippingAddress}</div>
              )}
              {order.shippingPhone && (
                <div className="font-mono text-slate-400">
                  {order.shippingPhone}
                </div>
              )}
            </div>
          )}

          <div className="w-full max-w-xs space-y-2 text-sm sm:ml-auto">
            <div className="flex justify-between text-slate-400">
              <span>Subtotal</span>
              <span className="font-mono">${Number(order.subtotal).toFixed(2)}</span>
            </div>
            <div className="flex justify-between text-slate-400">
              <span>Tax</span>
              <span className="font-mono">${Number(order.tax).toFixed(2)}</span>
            </div>
            <div className="flex justify-between text-slate-400">
              <span>Payment Method</span>
              <span className="font-mono text-amber-200">
                {order.paymentMethod === "COD" || !order.paymentMethod
                  ? "Cash on Delivery (COD)"
                  : order.paymentMethod}
              </span>
            </div>
            <div className="flex justify-between text-white font-bold text-base pt-2 border-t border-white/10">
              <span>Grand Total</span>
              <span className="font-mono text-amber-300">
                ${Number(order.grandTotal).toFixed(2)}
              </span>
            </div>
          </div>
        </div>
      </div>
      <ConfirmDialog
        open={confirmCancel}
        title="Cancel this order?"
        description="Once cancelled, this order cannot be resumed."
        confirmLabel="YES, CANCEL ORDER"
        loading={cancelling}
        onCancel={() => setConfirmCancel(false)}
        onConfirm={() => {
          setConfirmCancel(false);
          void handleCancel();
        }}
      />
    </div>
  );
}
