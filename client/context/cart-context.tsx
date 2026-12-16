"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { apiRequest, tokenStorage } from "@/lib/api";
import { CartItem } from "@/lib/types";

type CartContextValue = {
  items: CartItem[];
  itemCount: number;
  loading: boolean;
  drawerOpen: boolean;
  openDrawer: () => void;
  closeDrawer: () => void;
  refreshCart: () => Promise<void>;
  addToCart: (
    productId: string,
    inventoryId: string,
    quantity: number,
  ) => Promise<void>;
  updateQuantity: (productId: string, quantity: number) => Promise<void>;
  removeItem: (productId: string) => Promise<void>;
  clearCart: () => Promise<void>;
  resetLocalSession: () => void;
};

const CartContext = createContext<CartContextValue | null>(null);

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);

  const openDrawer = useCallback(() => setDrawerOpen(true), []);
  const closeDrawer = useCallback(() => setDrawerOpen(false), []);

  const refreshCart = useCallback(async () => {
    if (!tokenStorage.getCartSessionId()) {
      setItems([]);
      return;
    }

    setLoading(true);
    try {
      const res = await apiRequest<{ data: CartItem[] }>("/cart/me");
      setItems(res.data || []);
    } catch {
      setItems([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => void refreshCart(), 0);
    return () => clearTimeout(timer);
  }, [refreshCart]);

  const addToCart = useCallback(
    async (productId: string, inventoryId: string, quantity: number) => {
      await apiRequest("/cart/add-to-cart", {
        method: "POST",
        body: { productId, inventoryId, quantity },
      });
      await refreshCart();
    },
    [refreshCart],
  );

  const updateQuantity = useCallback(
    async (productId: string, quantity: number) => {
      await apiRequest(`/cart/items/${productId}`, {
        method: "PATCH",
        body: { quantity },
      });
      await refreshCart();
    },
    [refreshCart],
  );

  const removeItem = useCallback(
    async (productId: string) => {
      await apiRequest(`/cart/items/${productId}`, {
        method: "DELETE",
      });
      await refreshCart();
    },
    [refreshCart],
  );

  const clearCart = useCallback(async () => {
    await apiRequest("/cart", { method: "DELETE" });
    tokenStorage.clearCartSessionId();
    setItems([]);
  }, []);

  const resetLocalSession = useCallback(() => {
    tokenStorage.clearCartSessionId();
    setItems([]);
  }, []);

  const itemCount = useMemo(
    () => items.reduce((sum, item) => sum + item.quantity, 0),
    [items],
  );

  return (
    <CartContext.Provider
      value={{
        items,
        itemCount,
        loading,
        drawerOpen,
        openDrawer,
        closeDrawer,
        refreshCart,
        addToCart,
        updateQuantity,
        removeItem,
        clearCart,
        resetLocalSession,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used within CartProvider");
  return ctx;
}
