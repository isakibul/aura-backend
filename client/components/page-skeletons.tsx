import React from "react";

export function Skeleton({ className = "" }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={`animate-pulse rounded-lg bg-white/[0.06] ${className}`}
    />
  );
}

export function HomeCatalogSkeleton({ count = 6 }: { count?: number }) {
  return (
    <div className="grid gap-7 sm:grid-cols-2 lg:grid-cols-3">
      {Array.from({ length: count }).map((_, idx) => (
        <div
          key={idx}
          className="card-surface flex flex-col overflow-hidden rounded-3xl"
        >
          <div className="relative aspect-[4/3] w-full bg-[#080a10] p-3.5">
            <Skeleton className="h-full w-full rounded-none bg-white/[0.04]" />
            <Skeleton className="absolute top-3.5 left-3.5 h-6 w-20 rounded-full bg-white/[0.08]" />
          </div>

          <div className="flex flex-1 flex-col p-5 space-y-3">
            <Skeleton className="h-3 w-20" />
            <Skeleton className="h-5 w-3/4" />
            <div className="space-y-2 pt-0.5 flex-1">
              <Skeleton className="h-3.5 w-full" />
              <Skeleton className="h-3.5 w-5/6" />
            </div>

            <div className="flex items-center justify-between gap-3 pt-4 border-t border-white/10">
              <div className="space-y-1.5">
                <Skeleton className="h-6 w-20" />
                <Skeleton className="h-3 w-24" />
              </div>
              <Skeleton className="h-10 w-28 rounded-xl" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

export function HomePageSkeleton() {
  return (
    <div>
      {/* Hero Skeleton */}
      <section className="mx-auto max-w-7xl px-4 pt-12 pb-16 sm:px-6 lg:pt-16 lg:pb-20">
        <div className="grid items-center gap-10 lg:grid-cols-12">
          <div className="lg:col-span-7 space-y-6">
            <Skeleton className="h-7 w-60 rounded-full" />
            <div className="space-y-3">
              <Skeleton className="h-8 w-56" />
              <Skeleton className="h-14 w-80 sm:w-96" />
              <Skeleton className="h-14 w-64 sm:w-80" />
            </div>
            <div className="space-y-2 max-w-xl">
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-4 w-11/12" />
              <Skeleton className="h-4 w-2/3" />
            </div>
            <div className="pt-2">
              <Skeleton className="h-12 w-48 rounded-full" />
            </div>
          </div>

          <div className="lg:col-span-5 flex justify-center lg:justify-end">
            <div className="card-surface w-full max-w-[350px] overflow-hidden rounded-3xl p-2.5">
              <Skeleton className="aspect-[3/4] w-full rounded-2xl" />
            </div>
          </div>
        </div>
      </section>

      {/* Perks Strip Skeleton */}
      <div className="border-y border-white/10 bg-[#0a0c14]/90 py-3">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 sm:px-6">
          {[1, 2, 3, 4, 5].map((n) => (
            <Skeleton key={n} className="h-3.5 w-28" />
          ))}
        </div>
      </div>

      {/* Catalog Section Skeleton */}
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6">
        <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between mb-10">
          <div className="space-y-2">
            <Skeleton className="h-3.5 w-28" />
            <Skeleton className="h-9 w-56" />
          </div>
          <div className="flex flex-col sm:flex-row gap-2.5">
            <Skeleton className="h-10 w-full sm:w-60 rounded-xl" />
            <Skeleton className="h-10 w-24 rounded-xl" />
            <Skeleton className="h-10 w-40 rounded-xl" />
          </div>
        </div>

        <HomeCatalogSkeleton count={6} />
      </section>
    </div>
  );
}

export function ProductDetailsSkeleton() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6">
      <Skeleton className="h-4 w-48 mb-6" />

      <div className="card-surface rounded-2xl p-6 sm:p-8 space-y-8">
        <Skeleton className="h-72 sm:h-96 w-full rounded-xl" />

        <div className="flex flex-wrap items-center justify-between gap-3">
          <Skeleton className="h-7 w-28 rounded" />
          <Skeleton className="h-7 w-36 rounded-full" />
        </div>

        <div className="space-y-3">
          <Skeleton className="h-9 w-2/3" />
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-5/6" />
        </div>

        <div className="grid gap-3 sm:grid-cols-3 border-y border-white/10 py-5">
          {[1, 2, 3].map((n) => (
            <div
              key={n}
              className="rounded-xl border border-white/5 bg-[#080a10] p-3 space-y-2"
            >
              <Skeleton className="h-3 w-16" />
              <Skeleton className="h-4 w-32" />
            </div>
          ))}
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6">
          <div className="space-y-2">
            <Skeleton className="h-3 w-12" />
            <Skeleton className="h-9 w-28" />
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <Skeleton className="h-11 w-28 rounded-xl" />
            <Skeleton className="h-11 w-36 rounded-xl" />
            <Skeleton className="h-11 w-32 rounded-xl" />
          </div>
        </div>
      </div>
    </div>
  );
}

export function CartPageSkeleton() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6">
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-2">
          <Skeleton className="h-3.5 w-32" />
          <Skeleton className="h-9 w-40" />
        </div>
        <Skeleton className="h-9 w-28 rounded-xl" />
      </div>

      <div className="grid gap-8 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-8">
          {[1, 2, 3].map((n) => (
            <div
              key={n}
              className="card-surface flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-2xl p-5"
            >
              <div className="flex items-center gap-4">
                <Skeleton className="h-16 w-16 shrink-0 rounded-xl" />
                <div className="space-y-2">
                  <Skeleton className="h-3 w-20" />
                  <Skeleton className="h-5 w-44" />
                  <Skeleton className="h-3.5 w-24" />
                </div>
              </div>
              <div className="flex items-center gap-4">
                <Skeleton className="h-9 w-24 rounded-xl" />
                <Skeleton className="h-5 w-16" />
                <Skeleton className="h-5 w-5" />
              </div>
            </div>
          ))}
        </div>

        <div className="lg:col-span-4">
          <div className="card-surface rounded-2xl p-6 space-y-5">
            <Skeleton className="h-3.5 w-28" />
            <div className="space-y-3 border-y border-white/10 py-4">
              <div className="flex justify-between">
                <Skeleton className="h-4 w-16" />
                <Skeleton className="h-4 w-10" />
              </div>
              <div className="flex justify-between">
                <Skeleton className="h-4 w-20" />
                <Skeleton className="h-4 w-12" />
              </div>
              <div className="flex justify-between pt-2 border-t border-white/5">
                <Skeleton className="h-5 w-16" />
                <Skeleton className="h-5 w-20" />
              </div>
            </div>
            <Skeleton className="h-11 w-full rounded-xl" />
          </div>
        </div>
      </div>
    </div>
  );
}

export function CheckoutPageSkeleton() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6">
      <div className="mb-8 space-y-2">
        <Skeleton className="h-3.5 w-44" />
        <Skeleton className="h-9 w-36" />
      </div>

      <div className="grid gap-8 lg:grid-cols-12">
        <div className="card-surface rounded-2xl p-6 space-y-5 lg:col-span-7">
          <Skeleton className="h-3.5 w-32" />
          {[1, 2, 3].map((n) => (
            <div key={n} className="space-y-2">
              <Skeleton className="h-3 w-28" />
              <Skeleton className="h-10 w-full rounded-xl" />
            </div>
          ))}
          <Skeleton className="h-12 w-full rounded-xl" />
          <div className="space-y-3 border-t border-white/10 pt-5">
            <Skeleton className="h-3.5 w-32" />
            <div className="grid gap-3 sm:grid-cols-2">
              <Skeleton className="h-24 w-full rounded-xl" />
              <Skeleton className="h-24 w-full rounded-xl" />
            </div>
          </div>
        </div>

        <div className="lg:col-span-5">
          <div className="card-surface rounded-2xl p-6 space-y-5">
            <Skeleton className="h-3.5 w-28" />
            <div className="space-y-3">
              {[1, 2, 3].map((n) => (
                <div
                  key={n}
                  className="flex items-center justify-between border-b border-white/5 pb-2.5"
                >
                  <div className="space-y-1.5">
                    <Skeleton className="h-4 w-36" />
                    <Skeleton className="h-3 w-24" />
                  </div>
                  <Skeleton className="h-4 w-14" />
                </div>
              ))}
            </div>
            <div className="space-y-2.5 border-t border-white/10 pt-4">
              <div className="flex justify-between">
                <Skeleton className="h-4 w-16" />
                <Skeleton className="h-4 w-16" />
              </div>
              <div className="flex justify-between">
                <Skeleton className="h-4 w-28" />
                <Skeleton className="h-4 w-12" />
              </div>
              <div className="flex justify-between">
                <Skeleton className="h-4 w-16" />
                <Skeleton className="h-4 w-32" />
              </div>
              <div className="flex justify-between pt-2 border-t border-white/10">
                <Skeleton className="h-5 w-14" />
                <Skeleton className="h-5 w-20" />
              </div>
            </div>
            <Skeleton className="h-12 w-full rounded-xl" />
          </div>
        </div>
      </div>
    </div>
  );
}

export function OrdersRowsSkeleton({ count = 4 }: { count?: number }) {
  return (
    <div className="space-y-4">
      {Array.from({ length: count }).map((_, idx) => (
        <div
          key={idx}
          className="card-surface flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-2xl p-5"
        >
          <div className="space-y-2">
            <Skeleton className="h-3.5 w-56" />
            <Skeleton className="h-4 w-48" />
          </div>
          <div className="flex items-center gap-3">
            <Skeleton className="h-6 w-12 rounded-full" />
            <Skeleton className="h-6 w-24 rounded-full" />
            <Skeleton className="h-6 w-20" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function OrdersPageSkeleton() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6">
      <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-2">
          <Skeleton className="h-3.5 w-32" />
          <Skeleton className="h-9 w-40" />
        </div>
        <div className="flex flex-wrap gap-1.5">
          {[1, 2, 3, 4, 5, 6].map((n) => (
            <Skeleton key={n} className="h-8 w-20 rounded-lg" />
          ))}
        </div>
      </div>

      <OrdersRowsSkeleton count={4} />
    </div>
  );
}

export function OrderDetailsSkeleton() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 space-y-6">
      <Skeleton className="h-4 w-40" />

      <div className="card-surface rounded-2xl p-6 sm:p-8 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-5">
          <div className="space-y-2">
            <Skeleton className="h-3.5 w-48" />
            <Skeleton className="h-8 w-44" />
            <Skeleton className="h-3.5 w-36" />
          </div>
          <div className="flex items-center gap-2.5">
            <Skeleton className="h-9 w-24 rounded-xl" />
            <Skeleton className="h-9 w-32 rounded-xl" />
          </div>
        </div>

        <div className="grid grid-cols-4 gap-2">
          {[1, 2, 3, 4].map((n) => (
            <Skeleton key={n} className="h-14 rounded-xl" />
          ))}
        </div>

        <div className="space-y-3">
          {[1, 2, 3].map((n) => (
            <div
              key={n}
              className="flex items-center justify-between rounded-xl border border-white/5 bg-[#080a10] px-4 py-3"
            >
              <div className="space-y-1.5">
                <Skeleton className="h-4 w-44" />
                <Skeleton className="h-3 w-32" />
              </div>
              <Skeleton className="h-4 w-16" />
            </div>
          ))}
        </div>

        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-6 border-t border-white/10 pt-5">
          <div className="w-full max-w-sm rounded-xl border border-white/5 bg-[#080a10] p-4 space-y-2">
            <Skeleton className="h-3 w-28" />
            <Skeleton className="h-4 w-36" />
            <Skeleton className="h-3.5 w-52" />
            <Skeleton className="h-3.5 w-28" />
          </div>

          <div className="w-full max-w-xs space-y-2.5 sm:ml-auto">
            {[1, 2, 3].map((n) => (
              <div key={n} className="flex justify-between">
                <Skeleton className="h-4 w-24" />
                <Skeleton className="h-4 w-20" />
              </div>
            ))}
            <div className="flex justify-between pt-2 border-t border-white/10">
              <Skeleton className="h-5 w-24" />
              <Skeleton className="h-5 w-20" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export function ProfileCardsSkeleton() {
  return (
    <div className="grid gap-6 md:grid-cols-2">
      <div className="card-surface rounded-2xl p-6 space-y-4">
        <div className="flex items-center justify-between">
          <Skeleton className="h-3.5 w-28" />
          <Skeleton className="h-5 w-14 rounded" />
        </div>
        {[1, 2, 3, 4].map((n) => (
          <div key={n} className="space-y-1.5">
            <Skeleton className="h-3 w-20" />
            <Skeleton className="h-10 w-full rounded-xl" />
          </div>
        ))}
        <Skeleton className="h-10 w-full rounded-xl" />
      </div>

      <div className="card-surface rounded-2xl p-6 space-y-4 self-start">
        <Skeleton className="h-3.5 w-32" />
        {[1, 2].map((n) => (
          <div key={n} className="space-y-1.5">
            <Skeleton className="h-3 w-36" />
            <Skeleton className="h-10 w-full rounded-xl" />
          </div>
        ))}
        <Skeleton className="h-10 w-full rounded-xl" />
      </div>
    </div>
  );
}

export function ProfilePageSkeleton() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 space-y-8">
      <div className="space-y-2">
        <Skeleton className="h-3.5 w-36" />
        <Skeleton className="h-9 w-52" />
      </div>
      <ProfileCardsSkeleton />
    </div>
  );
}

export function AdminPageSkeleton() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-2">
          <Skeleton className="h-3.5 w-36" />
          <Skeleton className="h-9 w-56" />
        </div>
        <div className="flex flex-wrap gap-2">
          {[1, 2, 3, 4].map((n) => (
            <Skeleton key={n} className="h-9 w-24 rounded-xl" />
          ))}
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[1, 2, 3, 4].map((n) => (
          <div key={n} className="card-surface rounded-2xl p-5 space-y-2">
            <Skeleton className="h-3 w-28" />
            <Skeleton className="h-8 w-24" />
          </div>
        ))}
      </div>

      {/* Main Split */}
      <div className="grid gap-8 lg:grid-cols-12">
        <div className="card-surface rounded-2xl p-6 space-y-4 lg:col-span-4 self-start">
          <Skeleton className="h-3.5 w-28" />
          {[1, 2, 3, 4].map((n) => (
            <Skeleton key={n} className="h-10 w-full rounded-xl" />
          ))}
          <Skeleton className="h-20 w-full rounded-xl" />
          <Skeleton className="h-10 w-full rounded-xl" />
          <Skeleton className="h-10 w-full rounded-xl" />
        </div>

        <div className="space-y-3 lg:col-span-8">
          <div className="flex flex-col sm:flex-row gap-2.5 justify-between">
            <Skeleton className="h-10 w-full sm:w-64 rounded-xl" />
            <div className="flex gap-1.5">
              {[1, 2, 3, 4].map((n) => (
                <Skeleton key={n} className="h-8 w-20 rounded-lg" />
              ))}
            </div>
          </div>

          {[1, 2, 3, 4].map((n) => (
            <div key={n} className="card-surface rounded-2xl p-4 space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="space-y-2">
                  <Skeleton className="h-3.5 w-44" />
                  <Skeleton className="h-5 w-60" />
                </div>
                <div className="flex gap-2">
                  <Skeleton className="h-8 w-16 rounded-lg" />
                  <Skeleton className="h-8 w-24 rounded-lg" />
                  <Skeleton className="h-8 w-16 rounded-lg" />
                </div>
              </div>
              <div className="flex items-center gap-2 border-t border-white/5 pt-3">
                <Skeleton className="h-4 w-24" />
                <Skeleton className="h-8 w-20 rounded-lg" />
                <Skeleton className="h-8 w-14 rounded-lg" />
                <Skeleton className="h-8 w-16 rounded-lg" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function AuthCardSkeleton({ fields = 2 }: { fields?: number }) {
  return (
    <div className="mx-auto max-w-md px-4 py-16 sm:px-6">
      <div className="card-surface rounded-2xl p-7 space-y-5">
        <div className="space-y-2">
          <Skeleton className="h-3.5 w-32" />
          <Skeleton className="h-8 w-52" />
        </div>

        <div className="space-y-4">
          {Array.from({ length: fields }).map((_, idx) => (
            <div key={idx} className="space-y-1.5">
              <Skeleton className="h-3 w-24" />
              <Skeleton className="h-10 w-full rounded-xl" />
            </div>
          ))}
          <Skeleton className="h-11 w-full rounded-xl" />
        </div>

        <div className="flex items-center justify-between border-t border-white/10 pt-5">
          <Skeleton className="h-3.5 w-28" />
          <Skeleton className="h-3.5 w-28" />
        </div>
      </div>
    </div>
  );
}
