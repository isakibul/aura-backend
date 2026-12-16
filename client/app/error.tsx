"use client";

import Link from "next/link";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="mx-auto max-w-lg px-4 py-24 text-center sm:px-6">
      <div className="card-surface rounded-2xl p-8 space-y-5">
        <div className="font-mono text-xs text-rose-400">
          500 · UNEXPECTED ERROR
        </div>
        <h1 className="text-2xl font-bold text-white">Something went wrong</h1>
        <p className="text-sm text-slate-400">
          {error.message || "An unexpected error occurred while loading this page."}
        </p>
        <div className="flex items-center justify-center gap-3 pt-2">
          <button
            onClick={reset}
            className="rounded-xl border border-amber-500/45 bg-amber-500/20 px-5 py-2.5 font-mono text-xs text-amber-100 hover:bg-amber-500/30 cursor-pointer"
          >
            TRY AGAIN
          </button>
          <Link
            href="/"
            className="rounded-xl border border-white/10 bg-white/5 px-5 py-2.5 font-mono text-xs text-slate-300"
          >
            HOME
          </Link>
        </div>
      </div>
    </div>
  );
}
