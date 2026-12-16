"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useState } from "react";
import { useToast } from "@/context/toast-context";
import { ApiError, apiRequest } from "@/lib/api";

export default function ForgotPasswordPage() {
  const router = useRouter();
  const { showToast } = useToast();

  const [step, setStep] = useState<"request" | "reset">("request");
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleRequest = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await apiRequest("/auth/forgot-password", {
        method: "POST",
        body: { email },
      });
      showToast("If registered, a reset code was sent to your email.", "info");
      setStep("reset");
    } catch (error) {
      showToast(
        error instanceof ApiError ? error.message : "Request failed",
        "error",
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleReset = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await apiRequest("/auth/reset-password", {
        method: "POST",
        body: { email, code, newPassword },
      });
      showToast("Password reset! Please sign in.", "success");
      router.push("/login");
    } catch (error) {
      showToast(
        error instanceof ApiError ? error.message : "Reset failed",
        "error",
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-md px-4 py-16 sm:px-6">
      <div className="card-surface rounded-2xl p-7">
        <div className="font-mono text-xs text-amber-400 mb-2">
          PASSWORD RECOVERY
        </div>
        <h1 className="text-2xl font-bold text-white mb-6">
          {step === "request" ? "Forgot Password" : "Reset Password"}
        </h1>

        {step === "request" ? (
          <form onSubmit={(e) => void handleRequest(e)} className="space-y-4">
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

            <button
              type="submit"
              disabled={submitting}
              className="glow-amber w-full rounded-xl border border-amber-500/45 bg-amber-500/20 py-3 font-mono text-xs font-semibold text-amber-100 hover:bg-amber-500/30 disabled:opacity-40 cursor-pointer"
            >
              {submitting ? "SENDING..." : "SEND RESET CODE →"}
            </button>
          </form>
        ) : (
          <form onSubmit={(e) => void handleReset(e)} className="space-y-4">
            <div>
              <label className="block font-mono text-xs text-slate-400 mb-1.5">
                6-DIGIT CODE
              </label>
              <input
                type="text"
                required
                minLength={6}
                maxLength={6}
                value={code}
                onChange={(e) => setCode(e.target.value)}
                className="w-full rounded-xl border border-white/10 bg-[#080a10] px-4 py-2.5 font-mono text-sm tracking-widest text-white focus:border-amber-400/50 focus:outline-none"
              />
            </div>

            <div>
              <label className="block font-mono text-xs text-slate-400 mb-1.5">
                NEW PASSWORD
              </label>
              <input
                type="password"
                required
                minLength={8}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="w-full rounded-xl border border-white/10 bg-[#080a10] px-4 py-2.5 text-sm text-white focus:border-amber-400/50 focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="glow-amber w-full rounded-xl border border-amber-500/45 bg-amber-500/20 py-3 font-mono text-xs font-semibold text-amber-100 hover:bg-amber-500/30 disabled:opacity-40 cursor-pointer"
            >
              {submitting ? "UPDATING..." : "RESET PASSWORD →"}
            </button>
          </form>
        )}

        <div className="mt-6 border-t border-white/10 pt-5 font-mono text-xs text-slate-400">
          <Link href="/login" className="hover:text-amber-300">
            ← BACK TO SIGN IN
          </Link>
        </div>
      </div>
    </div>
  );
}
