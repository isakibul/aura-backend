"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useState } from "react";
import { useToast } from "@/context/toast-context";
import { ApiError, apiRequest } from "@/lib/api";

export default function RegisterPage() {
  const router = useRouter();
  const { showToast } = useToast();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await apiRequest("/auth/register", {
        method: "POST",
        body: { name, email, password },
      });
      showToast("Account created! Check your email for the 6-digit code.", "success");
      router.push(`/verify-email?email=${encodeURIComponent(email)}`);
    } catch (error) {
      showToast(
        error instanceof ApiError ? error.message : "Registration failed",
        "error",
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-md px-4 py-16 sm:px-6">
      <div className="card-surface rounded-2xl p-7">
        <div className="font-mono text-xs text-amber-400 mb-2">REGISTER</div>
        <h1 className="text-2xl font-bold text-white mb-6">Create Account</h1>

        <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
          <div>
            <label className="block font-mono text-xs text-slate-400 mb-1.5">
              FULL NAME
            </label>
            <input
              type="text"
              required
              minLength={2}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Ada Lovelace"
              className="w-full rounded-xl border border-white/10 bg-[#080a10] px-4 py-2.5 text-sm text-white focus:border-amber-400/50 focus:outline-none"
            />
          </div>

          <div>
            <label className="block font-mono text-xs text-slate-400 mb-1.5">
              EMAIL
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="ada@example.com"
              className="w-full rounded-xl border border-white/10 bg-[#080a10] px-4 py-2.5 text-sm text-white focus:border-amber-400/50 focus:outline-none"
            />
          </div>

          <div>
            <label className="block font-mono text-xs text-slate-400 mb-1.5">
              PASSWORD (MIN 8 CHARS)
            </label>
            <input
              type="password"
              required
              minLength={8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full rounded-xl border border-white/10 bg-[#080a10] px-4 py-2.5 text-sm text-white focus:border-amber-400/50 focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="glow-amber w-full rounded-xl border border-amber-500/45 bg-amber-500/20 py-3 font-mono text-xs font-semibold text-amber-100 hover:bg-amber-500/30 disabled:opacity-40 cursor-pointer"
          >
            {submitting ? "CREATING..." : "REGISTER →"}
          </button>
        </form>

        <div className="mt-6 flex items-center justify-between border-t border-white/10 pt-5 font-mono text-xs text-slate-400">
          <Link href="/login" className="hover:text-amber-300">
            ALREADY HAVE AN ACCOUNT?
          </Link>
          <Link href="/verify-email" className="hover:text-amber-300">
            VERIFY EMAIL
          </Link>
        </div>
      </div>
    </div>
  );
}
