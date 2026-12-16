"use client";

import Image from "next/image";
import Link from "next/link";
import { signOut, useSession } from "next-auth/react";
import { useEffect, useRef, useState } from "react";
import { useCart } from "@/context/cart-context";

function BagIcon({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z" />
      <path d="M3 6h18" />
      <path d="M16 10a4 4 0 0 1-8 0" />
    </svg>
  );
}

function UserIcon({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <circle cx="12" cy="8" r="4" />
      <path d="M20 21a8 8 0 0 0-16 0" />
    </svg>
  );
}

function OrdersIcon({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z" />
      <path d="m3.3 7 8.7 5 8.7-5" />
      <path d="M12 22V12" />
    </svg>
  );
}

function ShieldIcon({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z" />
    </svg>
  );
}

function LogoutIcon({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
      <polyline points="16 17 21 12 16 7" />
      <line x1="21" x2="9" y1="12" y2="12" />
    </svg>
  );
}

function ChevronIcon({ open }: { open: boolean }) {
  return (
    <svg
      className={`h-3.5 w-3.5 text-slate-400 transition-transform duration-200 ${
        open ? "rotate-180 text-amber-300" : ""
      }`}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="m6 9 6 6 6-6" />
    </svg>
  );
}

const getInitials = (name: string) =>
  name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("") || "U";

export function Navbar() {
  const { data: session, status } = useSession();
  const user = !session?.error ? (session?.user ?? null) : null;
  const { itemCount, openDrawer } = useCart();

  const [menuOpen, setMenuOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(e.target as Node)
      ) {
        setMenuOpen(false);
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMenuOpen(false);
    };

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  return (
    <header className="sticky top-0 z-40 border-b border-white/10 bg-[#090b13]/85 backdrop-blur-xl">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6">
        {/* Brand */}
        <Link href="/" className="flex items-center gap-3 group">
          <div className="relative h-9 w-9 overflow-hidden rounded-xl border border-amber-400/35 bg-[#090b13] shadow-[0_0_20px_-4px_rgba(245,158,11,0.6)]">
            <Image
              src="/logo.jpg"
              alt="Nexa Store logo"
              fill
              priority
              unoptimized
              className="object-cover"
            />
          </div>
          <div className="flex flex-col">
            <span className="text-base font-semibold tracking-tight text-white group-hover:text-amber-300 transition-colors leading-none">
              nexa.store
            </span>
            <span className="font-mono text-[9px] tracking-widest text-slate-500 mt-0.5">
              ESSENTIALS &amp; TECH
            </span>
          </div>
        </Link>

        {/* Right Actions: Cart + Profile Dropdown */}
        <div className="flex items-center gap-2.5">
          {/* Cart Icon Button with Corner Badge */}
          <button
            type="button"
            onClick={openDrawer}
            aria-label="Open shopping bag"
            className="relative flex h-9 w-9 items-center justify-center rounded-full border border-white/10 bg-white/[0.04] text-slate-200 hover:border-amber-400/45 hover:bg-amber-500/10 hover:text-amber-300 transition-all cursor-pointer"
          >
            <BagIcon className="h-4 w-4 text-amber-400" />
            <span
              className={`absolute -top-1 -right-1 flex h-4 min-w-4 items-center justify-center rounded-full px-1 font-mono text-[10px] font-bold ${
                itemCount > 0
                  ? "bg-amber-400 text-[#07080d] shadow-[0_0_10px_rgba(245,158,11,0.7)]"
                  : "border border-white/15 bg-[#121623] text-slate-400"
              }`}
            >
              {itemCount}
            </span>
          </button>

          {/* Profile Dropdown or Auth Buttons */}
          {status === "loading" ? (
            <div
              aria-hidden="true"
              className="h-9 w-24 animate-pulse rounded-full border border-white/10 bg-white/[0.05]"
            />
          ) : user ? (
            <div ref={dropdownRef} className="relative">
              <button
                type="button"
                onClick={() => setMenuOpen((prev) => !prev)}
                aria-expanded={menuOpen}
                aria-haspopup="menu"
                className={`inline-flex items-center gap-2.5 rounded-full border py-1 pl-1.5 pr-3 transition-all cursor-pointer ${
                  menuOpen
                    ? "border-amber-400/50 bg-amber-500/10"
                    : "border-white/10 bg-white/[0.04] hover:border-white/25"
                }`}
              >
                <span className="flex h-7 w-7 items-center justify-center rounded-full bg-gradient-to-br from-amber-400 to-rose-500 font-mono text-[11px] font-bold text-[#07080d]">
                  {getInitials(user.name)}
                </span>
                <span className="hidden sm:inline max-w-[110px] truncate text-xs font-medium text-slate-100">
                  {user.name}
                </span>
                <ChevronIcon open={menuOpen} />
              </button>

              {menuOpen && (
                <div
                  role="menu"
                  className="card-surface absolute right-0 mt-2.5 w-64 origin-top-right rounded-2xl p-2 shadow-2xl backdrop-blur-xl"
                >
                  <div className="rounded-xl bg-white/[0.03] px-3 py-2.5 mb-1.5 border border-white/5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate text-sm font-semibold text-white">
                        {user.name}
                      </span>
                      <span className="rounded border border-amber-500/35 bg-amber-500/10 px-1.5 py-0.5 font-mono text-[9px] text-amber-300">
                        {user.role}
                      </span>
                    </div>
                    <div className="truncate font-mono text-[11px] text-slate-400 mt-0.5">
                      {user.email}
                    </div>
                  </div>

                  <div className="space-y-0.5">
                    <Link
                      href="/profile"
                      onClick={() => setMenuOpen(false)}
                      className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-slate-200 hover:bg-white/5 hover:text-amber-300 transition-colors"
                    >
                      <UserIcon className="h-4 w-4 text-slate-400" />
                      <span>Account Settings</span>
                    </Link>

                    <Link
                      href="/orders"
                      onClick={() => setMenuOpen(false)}
                      className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-slate-200 hover:bg-white/5 hover:text-amber-300 transition-colors"
                    >
                      <OrdersIcon className="h-4 w-4 text-slate-400" />
                      <span>My Orders</span>
                    </Link>

                    {user.role === "ADMIN" && (
                      <Link
                        href="/admin"
                        onClick={() => setMenuOpen(false)}
                        className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-amber-200 hover:bg-amber-500/10 transition-colors"
                      >
                        <ShieldIcon className="h-4 w-4 text-amber-400" />
                        <span>Admin Console</span>
                      </Link>
                    )}
                  </div>

                  <div className="mt-1.5 border-t border-white/10 pt-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        setMenuOpen(false);
                        void signOut({ redirect: false });
                      }}
                      className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-rose-300 hover:bg-rose-500/10 transition-colors cursor-pointer"
                    >
                      <LogoutIcon className="h-4 w-4" />
                      <span>Sign Out</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <Link
                href="/login"
                className="inline-flex items-center gap-2 rounded-full border border-amber-400/45 bg-gradient-to-r from-amber-500/20 to-rose-500/20 px-4 py-2 text-xs font-semibold text-amber-100 hover:from-amber-500/30 hover:to-rose-500/30 transition-all"
              >
                <UserIcon className="h-3.5 w-3.5 text-amber-300" />
                <span>Sign In</span>
              </Link>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
