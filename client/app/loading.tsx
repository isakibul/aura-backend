"use client";

import { usePathname } from "next/navigation";
import {
  AdminPageSkeleton,
  AuthCardSkeleton,
  CartPageSkeleton,
  CheckoutPageSkeleton,
  HomePageSkeleton,
  OrderDetailsSkeleton,
  OrdersPageSkeleton,
  ProductDetailsSkeleton,
  ProfilePageSkeleton,
} from "@/components/page-skeletons";

export default function Loading() {
  const pathname = usePathname();

  if (pathname === "/login") return <AuthCardSkeleton fields={2} />;
  if (pathname === "/register") return <AuthCardSkeleton fields={3} />;
  if (pathname === "/forgot-password") return <AuthCardSkeleton fields={1} />;
  if (pathname === "/verify-email") return <AuthCardSkeleton fields={2} />;
  if (pathname === "/cart") return <CartPageSkeleton />;
  if (pathname === "/checkout") return <CheckoutPageSkeleton />;
  if (pathname === "/orders") return <OrdersPageSkeleton />;
  if (pathname?.startsWith("/orders/")) return <OrderDetailsSkeleton />;
  if (pathname?.startsWith("/products/")) return <ProductDetailsSkeleton />;
  if (pathname === "/profile") return <ProfilePageSkeleton />;
  if (pathname?.startsWith("/admin")) return <AdminPageSkeleton />;

  return <HomePageSkeleton />;
}
