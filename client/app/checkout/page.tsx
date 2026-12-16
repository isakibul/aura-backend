"use client";

import { useSession } from "next-auth/react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useEffect, useState } from "react";
import { CheckoutPageSkeleton } from "@/components/page-skeletons";
import { useCart } from "@/context/cart-context";
import { useToast } from "@/context/toast-context";
import { ApiError, apiRequest, tokenStorage } from "@/lib/api";
import { Order, Product, UserProfile } from "@/lib/types";

export default function CheckoutPage() {
  const router = useRouter();
  const { data: session, status: sessionStatus } = useSession();
  const authLoading = sessionStatus === "loading";
  const user = !session?.error ? (session?.user ?? null) : null;
  const { items, loading: cartLoading, resetLocalSession } = useCart();
  const { showToast } = useToast();

  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [profileLoaded, setProfileLoaded] = useState(false);
  const [name, setName] = useState("");
  const [address, setAddress] = useState("");
  const [phone, setPhone] = useState("");
  const [paymentMethod] = useState<"COD">("COD");
  const [productMap, setProductMap] = useState<Record<string, Product>>({});
  const [placing, setPlacing] = useState(false);

  useEffect(() => {
    if (authLoading || !user) return;

    let active = true;
    const loadProfile = async () => {
      try {
        const res = await apiRequest<UserProfile>("/users/me", { auth: true });
        if (!active) return;
        setProfile(res);
        setName(res.name || user.name);
        setAddress(res.address || "");
        setPhone(res.phone || "");
      } catch {
        if (active) setName(user.name);
      } finally {
        if (active) setProfileLoaded(true);
      }
    };

    const timer = setTimeout(() => void loadProfile(), 0);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [user, authLoading]);

  useEffect(() => {
    if (items.length === 0) return;

    let active = true;
    const loadProducts = async () => {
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

    const timer = setTimeout(() => void loadProducts(), 0);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [items, productMap]);

  const subtotal = items.reduce((sum, item) => {
    const product = productMap[item.productId];
    return sum + (product ? Number(product.price) * item.quantity : 0);
  }, 0);

  const handlePlaceOrder = async (e: FormEvent) => {
    e.preventDefault();
    if (!user) {
      router.push("/login");
      return;
    }

    const cartSessionId = tokenStorage.getCartSessionId();
    if (!cartSessionId) {
      showToast("No active bag session", "error");
      return;
    }

    setPlacing(true);
    try {
      // Sync shipping profile before checkout
      const profilePayload = {
        name: name.trim() || user.name,
        ...(address.trim() ? { address: address.trim() } : {}),
        ...(phone.trim() ? { phone: phone.trim() } : {}),
      };

      if (profile) {
        await apiRequest(`/users/${profile.id}`, {
          method: "PUT",
          body: profilePayload,
          auth: true,
        }).catch(() => {});
      } else {
        await apiRequest("/users/me", {
          method: "POST",
          body: profilePayload,
          auth: true,
        }).catch(() => {});
      }

      const order = await apiRequest<Order>("/orders/checkout", {
        method: "POST",
        body: {
          cartSessionId,
          shippingName: name.trim() || user.name,
          shippingPhone: phone.trim() || undefined,
          shippingAddress: address.trim() || undefined,
          paymentMethod,
        },
        auth: true,
      });

      resetLocalSession();
      showToast("Order placed successfully!", "success");
      router.push(`/orders/${order.id}?confirmed=1`);
    } catch (error) {
      showToast(
        error instanceof ApiError ? error.message : "Checkout failed",
        "error",
      );
    } finally {
      setPlacing(false);
    }
  };

  if (authLoading || cartLoading || (Boolean(user) && !profileLoaded)) {
    return <CheckoutPageSkeleton />;
  }

  if (!user) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-16 text-center sm:px-6">
        <p className="font-mono text-sm text-slate-400 mb-4">
          SIGN IN TO COMPLETE CHECKOUT
        </p>
        <Link
          href="/login"
          className="inline-block rounded-xl border border-amber-500/40 bg-amber-500/15 px-5 py-2.5 font-mono text-xs text-amber-200"
        >
          SIGN IN →
        </Link>
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-16 text-center sm:px-6">
        <p className="font-mono text-sm text-slate-400 mb-4">
          YOUR BAG IS EMPTY
        </p>
        <Link
          href="/"
          className="inline-block rounded-xl border border-amber-500/40 bg-amber-500/15 px-5 py-2.5 font-mono text-xs text-amber-200"
        >
          RETURN TO SHOP →
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6">
      <div className="mb-8">
        <p className="font-mono text-xs text-amber-400 mb-1">
          CHECKOUT · REVIEW &amp; CONFIRM
        </p>
        <h1 className="text-3xl font-bold text-white">Checkout</h1>
      </div>

      <form
        onSubmit={(e) => void handlePlaceOrder(e)}
        className="grid gap-8 lg:grid-cols-12"
      >
        <div className="card-surface rounded-2xl p-6 space-y-5 lg:col-span-7">
          <div className="font-mono text-xs text-amber-400">
            SHIPPING DETAILS
          </div>

          <div>
            <label className="block font-mono text-xs text-slate-400 mb-1.5">
              RECIPIENT NAME
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full rounded-xl border border-white/10 bg-[#080a10] px-4 py-2.5 text-sm text-white focus:border-amber-400/50 focus:outline-none"
            />
          </div>

          <div>
            <label className="block font-mono text-xs text-slate-400 mb-1.5">
              DELIVERY ADDRESS
            </label>
            <input
              type="text"
              required
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="123 Main St, City, Country"
              className="w-full rounded-xl border border-white/10 bg-[#080a10] px-4 py-2.5 text-sm text-white focus:border-amber-400/50 focus:outline-none"
            />
          </div>

          <div>
            <label className="block font-mono text-xs text-slate-400 mb-1.5">
              PHONE NUMBER
            </label>
            <input
              type="text"
              required
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+1 555 0100"
              className="w-full rounded-xl border border-white/10 bg-[#080a10] px-4 py-2.5 text-sm text-white focus:border-amber-400/50 focus:outline-none"
            />
          </div>

          <div className="rounded-xl border border-white/5 bg-[#080a10] p-4 font-mono text-xs text-slate-400">
            Confirmation email will be sent to{" "}
            <span className="text-amber-300">{user.email}</span>
          </div>

          <div className="space-y-3 border-t border-white/10 pt-5">
            <div className="font-mono text-xs text-amber-400">
              PAYMENT METHOD
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <label className="relative flex cursor-pointer items-start gap-3 rounded-xl border border-amber-500/50 bg-amber-500/10 p-4 transition-all">
                <input
                  type="radio"
                  name="paymentMethod"
                  value="COD"
                  checked={paymentMethod === "COD"}
                  readOnly
                  className="mt-1 accent-amber-400"
                />
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-semibold text-white">
                      Cash on Delivery
                    </span>
                    <span className="rounded border border-emerald-500/35 bg-emerald-500/10 px-1.5 py-0.5 font-mono text-[9px] text-emerald-300">
                      COD
                    </span>
                  </div>
                  <p className="text-xs text-slate-400">
                    Pay in cash when your order is delivered.
                  </p>
                </div>
              </label>

              <div
                aria-disabled="true"
                className="relative flex cursor-not-allowed items-start gap-3 rounded-xl border border-white/10 bg-[#080a10]/70 p-4 opacity-55"
              >
                <input
                  type="radio"
                  name="paymentMethod"
                  value="ONLINE"
                  disabled
                  className="mt-1 cursor-not-allowed"
                />
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-semibold text-slate-300">
                      Online Payment
                    </span>
                    <span className="rounded border border-white/15 bg-white/5 px-1.5 py-0.5 font-mono text-[9px] text-slate-400">
                      UNAVAILABLE
                    </span>
                  </div>
                  <p className="text-xs text-slate-500">
                    Cards &amp; instant checkout coming soon.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="lg:col-span-5">
          <div className="card-surface rounded-2xl p-6 space-y-5">
            <div className="font-mono text-xs text-amber-400">
              ORDER ITEMS ({items.length})
            </div>

            <div className="space-y-3 max-h-64 overflow-y-auto pr-1">
              {items.map((item) => {
                const product = productMap[item.productId];
                const price = product ? Number(product.price) : 0;

                return (
                  <div
                    key={item.productId}
                    className="flex items-center justify-between text-sm border-b border-white/5 pb-2.5"
                  >
                    <div>
                      <div className="font-medium text-white">
                        {product?.name || item.productId}
                      </div>
                      <div className="font-mono text-xs text-slate-500">
                        Qty {item.quantity} × ${price.toFixed(2)}
                      </div>
                    </div>
                    <div className="font-mono text-amber-300">
                      ${(price * item.quantity).toFixed(2)}
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="space-y-2 border-t border-white/10 pt-4 text-sm">
              <div className="flex justify-between text-slate-400">
                <span>Subtotal</span>
                <span className="font-mono">${subtotal.toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-slate-400">
                <span>Express Shipping</span>
                <span className="font-mono text-emerald-400">FREE</span>
              </div>
              <div className="flex justify-between text-slate-400">
                <span>Payment</span>
                <span className="font-mono text-amber-200">
                  Cash on Delivery (COD)
                </span>
              </div>
              <div className="flex justify-between text-white font-bold text-base pt-2 border-t border-white/10">
                <span>Total</span>
                <span className="font-mono text-amber-300">
                  ${subtotal.toFixed(2)}
                </span>
              </div>
            </div>

            <button
              type="submit"
              disabled={placing}
              className="glow-amber w-full rounded-xl border border-amber-500/45 bg-amber-500/20 py-3 font-mono text-xs font-semibold text-amber-100 hover:bg-amber-500/30 disabled:opacity-40 cursor-pointer"
            >
              {placing ? "PLACING ORDER..." : "PLACE ORDER (COD) →"}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
