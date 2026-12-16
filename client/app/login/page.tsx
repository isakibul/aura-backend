"use client";

import { signIn } from "next-auth/react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useState } from "react";
import { useToast } from "@/context/toast-context";

const DEMO_ADMIN_EMAIL =
  process.env.NEXT_PUBLIC_DEMO_ADMIN_EMAIL || "admin@nexa.store";
const DEMO_ADMIN_PASSWORD =
  process.env.NEXT_PUBLIC_DEMO_ADMIN_PASSWORD || "Admin@123456!";

export default function LoginPage() {
  const router = useRouter();
  const { showToast } = useToast();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await signIn("credentials", {
        email,
        password,
        redirect: false,
      });

      if (res?.error) {
        throw new Error(
          res.code && res.code !== "credentials"
            ? res.code
            : res.error === "CredentialsSignin"
              ? "Invalid credentials or unverified account"
              : res.error,
        );
      }

      showToast("Signed in successfully", "success");
      const rawCallback =
        typeof window !== "undefined"
          ? new URLSearchParams(window.location.search).get("callbackUrl")
          : null;
      const safeCallback =
        rawCallback && rawCallback.startsWith("/") && !rawCallback.startsWith("//")
          ? rawCallback
          : "/";
      router.push(safeCallback);
      router.refresh();
    } catch (error) {
      showToast(
        error instanceof Error ? error.message : "Invalid credentials",
        "error",
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-md px-4 py-16 sm:px-6">
      <div className="card-surface rounded-2xl p-7">
        <div className="font-mono text-xs text-amber-400 mb-2">SIGN IN</div>
        <h1 className="text-2xl font-bold text-white mb-6">
          Connect to Nexa Store
        </h1>

        <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
          <div>
            <label className="block font-mono text-xs text-slate-400 mb-1.5">
              EMAIL
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full rounded-xl border border-white/10 bg-[#080a10] px-4 py-2.5 text-sm text-white focus:border-amber-400/50 focus:outline-none"
            />
          </div>

          <div>
            <label className="block font-mono text-xs text-slate-400 mb-1.5">
              PASSWORD
            </label>
            <div className="relative">
              <input
                type={showPassword ? "text" : "password"}
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full rounded-xl border border-white/10 bg-[#080a10] px-4 py-2.5 pr-16 text-sm text-white focus:border-amber-400/50 focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                className="absolute right-3 top-1/2 -translate-y-1/2 font-mono text-[10px] text-slate-400 hover:text-amber-300 cursor-pointer"
              >
                {showPassword ? "HIDE" : "SHOW"}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="glow-amber w-full rounded-xl border border-amber-500/45 bg-amber-500/20 py-3 font-mono text-xs font-semibold text-amber-100 hover:bg-amber-500/30 disabled:opacity-40 cursor-pointer"
          >
            {submitting ? "AUTHENTICATING..." : "SIGN IN →"}
          </button>
        </form>

        <div className="mt-6 flex items-center justify-between border-t border-white/10 pt-5 font-mono text-xs text-slate-400">
          <Link href="/register" className="hover:text-amber-300">
            CREATE ACCOUNT
          </Link>
          <Link href="/forgot-password" className="hover:text-amber-300">
            FORGOT PASSWORD?
          </Link>
        </div>

        <div className="mt-5 rounded-xl border border-amber-500/25 bg-amber-500/[0.06] p-4">
          <div className="flex items-center justify-between gap-2 mb-2">
            <span className="font-mono text-[10px] tracking-wider text-amber-300">
              PORTFOLIO DEMO ADMIN
            </span>
            <button
              type="button"
              onClick={() => {
                setEmail(DEMO_ADMIN_EMAIL);
                setPassword(DEMO_ADMIN_PASSWORD);
                showToast("Demo admin credentials filled", "info");
              }}
              className="rounded-lg border border-amber-400/40 bg-amber-500/15 px-2.5 py-1 font-mono text-[10px] font-semibold text-amber-200 hover:bg-amber-500/25 transition-colors cursor-pointer"
            >
              USE DEMO ADMIN
            </button>
          </div>
          <div className="space-y-1 font-mono text-[11px] text-slate-300">
            <div>
              <span className="text-slate-500">Email:</span> {DEMO_ADMIN_EMAIL}
            </div>
            <div>
              <span className="text-slate-500">Pass:</span>{" "}
              {DEMO_ADMIN_PASSWORD}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
