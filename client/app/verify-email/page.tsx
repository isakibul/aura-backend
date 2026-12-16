"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useState } from "react";
import { useToast } from "@/context/toast-context";
import { ApiError, apiRequest } from "@/lib/api";

export default function VerifyEmailPage() {
  const router = useRouter();
  const { showToast } = useToast();

  const [email, setEmail] = useState(() =>
    typeof window !== "undefined"
      ? new URLSearchParams(window.location.search).get("email") || ""
      : "",
  );
  const [code, setCode] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [resending, setResending] = useState(false);

  const handleVerify = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await apiRequest("/auth/verify-email", {
        method: "POST",
        body: { email, code },
      });
      showToast("Email verified! You can now sign in.", "success");
      router.push("/login");
    } catch (error) {
      showToast(
        error instanceof ApiError ? error.message : "Verification failed",
        "error",
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleResend = async () => {
    if (!email) {
      showToast("Enter your email address first", "error");
      return;
    }
    setResending(true);
    try {
      await apiRequest("/auth/resend-verification", {
        method: "POST",
        body: { email },
      });
      showToast("Verification code resent", "success");
    } catch (error) {
      showToast(
        error instanceof ApiError ? error.message : "Failed to resend code",
        "error",
      );
    } finally {
      setResending(false);
    }
  };

  return (
    <div className="mx-auto max-w-md px-4 py-16 sm:px-6">
      <div className="card-surface rounded-2xl p-7">
        <div className="font-mono text-xs text-amber-400 mb-2">
          VERIFY EMAIL
        </div>
        <h1 className="text-2xl font-bold text-white mb-6">
          Enter 6-Digit Code
        </h1>

        <form onSubmit={(e) => void handleVerify(e)} className="space-y-4">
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
              VERIFICATION CODE
            </label>
            <input
              type="text"
              required
              minLength={6}
              maxLength={6}
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder="123456"
              className="w-full rounded-xl border border-white/10 bg-[#080a10] px-4 py-2.5 font-mono text-sm tracking-widest text-white focus:border-amber-400/50 focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="glow-amber w-full rounded-xl border border-amber-500/45 bg-amber-500/20 py-3 font-mono text-xs font-semibold text-amber-100 hover:bg-amber-500/30 disabled:opacity-40 cursor-pointer"
          >
            {submitting ? "VERIFYING..." : "VERIFY EMAIL →"}
          </button>
        </form>

        <div className="mt-6 flex items-center justify-between border-t border-white/10 pt-5 font-mono text-xs text-slate-400">
          <button
            type="button"
            disabled={resending}
            onClick={() => void handleResend()}
            className="hover:text-amber-300 cursor-pointer"
          >
            {resending ? "SENDING..." : "RESEND CODE"}
          </button>
          <Link href="/login" className="hover:text-amber-300">
            BACK TO SIGN IN
          </Link>
        </div>
      </div>
    </div>
  );
}
