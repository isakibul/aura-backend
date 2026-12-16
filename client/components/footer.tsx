import Image from "next/image";
import Link from "next/link";

export function Footer() {
  return (
    <footer className="mt-auto border-t border-white/10 bg-[#07080d]/90 py-10">
      <div className="mx-auto grid max-w-7xl gap-8 px-4 sm:grid-cols-3 sm:px-6">
        <div className="space-y-2.5">
          <Link href="/" className="inline-flex items-center gap-2.5">
            <div className="relative h-7 w-7 overflow-hidden rounded-lg border border-amber-400/35 bg-[#090b13]">
              <Image
                src="/logo.jpg"
                alt="Nexa Store logo"
                fill
                unoptimized
                className="object-cover"
              />
            </div>
            <span className="font-semibold text-white">nexa.store</span>
          </Link>
          <p className="text-xs text-slate-400 leading-relaxed max-w-xs">
            Curated hardware, desk setups, and everyday essentials with live
            inventory and express order fulfillment.
          </p>
        </div>

        <div className="space-y-2 font-mono text-xs">
          <div className="text-amber-400">SHOP</div>
          <div className="flex flex-col gap-1.5 text-slate-400">
            <Link href="/" className="hover:text-white">
              All Products
            </Link>
            <Link href="/cart" className="hover:text-white">
              Shopping Bag
            </Link>
            <Link href="/orders" className="hover:text-white">
              Order History
            </Link>
          </div>
        </div>

        <div className="space-y-2 font-mono text-xs">
          <div className="text-amber-400">ACCOUNT</div>
          <div className="flex flex-col gap-1.5 text-slate-400">
            <Link href="/profile" className="hover:text-white">
              My Profile
            </Link>
            <Link href="/login" className="hover:text-white">
              Sign In
            </Link>
            <Link href="/register" className="hover:text-white">
              Create Account
            </Link>
          </div>
        </div>
      </div>

      <div className="mx-auto mt-8 flex max-w-7xl flex-col items-center justify-between gap-3 border-t border-white/5 px-4 pt-6 sm:flex-row sm:px-6">
        <p className="font-mono text-[11px] text-slate-500">
          © {new Date().getFullYear()} NEXA STORE. ALL RIGHTS RESERVED.
        </p>
        <p className="font-mono text-[11px] text-slate-500">
          SECURE CHECKOUT • FAST DISPATCH
        </p>
      </div>
    </footer>
  );
}
