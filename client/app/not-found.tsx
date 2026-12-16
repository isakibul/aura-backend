import Link from "next/link";

export default function NotFound() {
  return (
    <div className="mx-auto max-w-lg px-4 py-24 text-center sm:px-6">
      <div className="card-surface rounded-2xl p-8 space-y-5">
        <div className="font-mono text-xs text-amber-400">404 · NOT FOUND</div>
        <h1 className="text-3xl font-bold text-white">Page Not Found</h1>
        <p className="text-sm text-slate-400">
          The page or product you requested does not exist or was moved.
        </p>
        <Link
          href="/"
          className="inline-block rounded-xl border border-amber-500/45 bg-amber-500/20 px-6 py-2.5 font-mono text-xs text-amber-100 hover:bg-amber-500/30"
        >
          ← RETURN TO SHOP
        </Link>
      </div>
    </div>
  );
}
