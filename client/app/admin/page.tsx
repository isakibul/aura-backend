"use client";

import { useSession } from "next-auth/react";
import Link from "next/link";
import { FormEvent, useCallback, useEffect, useMemo, useState } from "react";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { AdminPageSkeleton } from "@/components/page-skeletons";
import { useToast } from "@/context/toast-context";
import { ApiError, apiRequest } from "@/lib/api";
import {
  AccountStatus,
  AdminUserRecord,
  EmailRecord,
  Order,
  OrderStatus,
  PaginationMeta,
  Product,
  ProductStatus,
  Role,
  UserProfile,
} from "@/lib/types";

type InventoryHistoryEntry = {
  id: string;
  actionType: "In" | "Out";
  quantityChanged: number;
  lastQuantity: number;
  newQuantity: number;
  createdAt: string;
};

type InventoryDetails = {
  id: string;
  sku: string;
  productId: string;
  quantity: number;
  histories: InventoryHistoryEntry[];
};

export default function AdminPage() {
  const { data: session, status: sessionStatus } = useSession();
  const authLoading = sessionStatus === "loading";
  const user = !session?.error ? (session?.user ?? null) : null;
  const { showToast } = useToast();

  const [tab, setTab] = useState<"products" | "orders" | "users" | "emails">(
    "products",
  );
  const [initialLoading, setInitialLoading] = useState(true);
  const [products, setProducts] = useState<Product[]>([]);
  const [stockMap, setStockMap] = useState<Record<string, number>>({});
  const [productStatusFilter, setProductStatusFilter] = useState<
    "ALL" | ProductStatus
  >("ALL");
  const [productSearch, setProductSearch] = useState("");
  const [orders, setOrders] = useState<Order[]>([]);
  const [orderMeta, setOrderMeta] = useState<PaginationMeta | null>(null);
  const [orderPage, setOrderPage] = useState(1);
  const [customerModal, setCustomerModal] = useState<UserProfile | null>(null);
  const [loadingCustomer, setLoadingCustomer] = useState(false);
  const [adminUsers, setAdminUsers] = useState<AdminUserRecord[]>([]);
  const [userMeta, setUserMeta] = useState<PaginationMeta | null>(null);
  const [userPage, setUserPage] = useState(1);
  const [userSearch, setUserSearch] = useState("");
  const [userRoleFilter, setUserRoleFilter] = useState<"ALL" | Role>("ALL");
  const [userStatusFilter, setUserStatusFilter] = useState<
    "ALL" | AccountStatus
  >("ALL");
  const [emails, setEmails] = useState<EmailRecord[]>([]);

  // Create product form
  const [sku, setSku] = useState("");
  const [name, setName] = useState("");
  const [price, setPrice] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [description, setDescription] = useState("");
  const [status, setStatus] = useState<ProductStatus>("PUBLISHED");
  const [uploadingCreateImage, setUploadingCreateImage] = useState(false);

  // Edit product modal
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [deletingProduct, setDeletingProduct] = useState<Product | null>(null);
  const [editName, setEditName] = useState("");
  const [editPrice, setEditPrice] = useState("");
  const [editImageUrl, setEditImageUrl] = useState("");
  const [editDescription, setEditDescription] = useState("");
  const [editStatus, setEditStatus] = useState<ProductStatus>("PUBLISHED");
  const [savingEdit, setSavingEdit] = useState(false);
  const [uploadingEditImage, setUploadingEditImage] = useState(false);

  // Stock update input & history modal
  const [stockQty, setStockQty] = useState<Record<string, string>>({});
  const [inventoryModal, setInventoryModal] = useState<InventoryDetails | null>(
    null,
  );
  const [loadingInventory, setLoadingInventory] = useState(false);

  // Orders filter & expanded items
  const [orderSearch, setOrderSearch] = useState("");
  const [orderStatusFilter, setOrderStatusFilter] = useState<
    "ALL" | OrderStatus
  >("ALL");
  const [expandedOrderId, setExpandedOrderId] = useState<string | null>(null);

  // Send email form & filter
  const [emailRecipient, setEmailRecipient] = useState("");
  const [emailSubject, setEmailSubject] = useState("");
  const [emailBody, setEmailBody] = useState("");
  const [sendingEmail, setSendingEmail] = useState(false);
  const [emailSearch, setEmailSearch] = useState("");

  const loadAll = useCallback(async () => {
    try {
      const [prodRes, ordRes, emailRes, usersRes] = await Promise.all([
        apiRequest<{ data: Product[] }>("/products?limit=50"),
        apiRequest<{ data: Order[]; meta?: PaginationMeta }>(
          `/orders?page=${orderPage}&limit=15`,
          { auth: true },
        ),
        apiRequest<{ data?: EmailRecord[] } | EmailRecord[]>("/emails", {
          auth: true,
        }),
        apiRequest<{ data: AdminUserRecord[]; meta?: PaginationMeta }>(
          `/auth/users?page=${userPage}&limit=20`,
          { auth: true },
        ),
      ]);
      const loadedProducts = prodRes.data || [];
      setProducts(loadedProducts);
      setOrders(ordRes.data || []);
      setOrderMeta(ordRes.meta || null);
      setEmails(Array.isArray(emailRes) ? emailRes : emailRes.data || []);
      setAdminUsers(usersRes.data || []);
      setUserMeta(usersRes.meta || null);

      // Fetch live stock counts inline for products with inventoryId
      const invIds = loadedProducts
        .map((p) => p.inventoryId)
        .filter((id): id is string => Boolean(id));
      if (invIds.length > 0) {
        const invResults = await Promise.allSettled(
          invIds.map((id) =>
            apiRequest<{ id: string; quantity: number }>(`/inventories/${id}`, {
              auth: true,
            }),
          ),
        );
        const nextStock: Record<string, number> = {};
        invResults.forEach((r) => {
          if (r.status === "fulfilled") {
            nextStock[r.value.id] = r.value.quantity;
          }
        });
        setStockMap(nextStock);
      }
    } catch (error) {
      showToast(
        error instanceof ApiError ? error.message : "Failed to load admin data",
        "error",
      );
    } finally {
      setInitialLoading(false);
    }
  }, [orderPage, userPage, showToast]);

  useEffect(() => {
    if (authLoading || user?.role !== "ADMIN") return;
    const timer = setTimeout(() => void loadAll(), 0);
    return () => clearTimeout(timer);
  }, [authLoading, user, loadAll]);

  const metrics = useMemo(() => {
    const revenue = orders
      .filter((o) => o.status !== "CANCELLED")
      .reduce((sum, o) => sum + Number(o.grandTotal), 0);
    const pendingOrders = orders.filter((o) => o.status === "PENDING").length;
    const publishedProducts = products.filter(
      (p) => p.status === "PUBLISHED",
    ).length;

    return {
      revenue,
      pendingOrders,
      totalOrders: orders.length,
      publishedProducts,
      totalProducts: products.length,
    };
  }, [orders, products]);

  const filteredProducts = useMemo(() => {
    const q = productSearch.trim().toLowerCase();
    return products.filter((p) => {
      if (productStatusFilter !== "ALL" && p.status !== productStatusFilter) {
        return false;
      }
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) || p.sku.toLowerCase().includes(q)
      );
    });
  }, [products, productSearch, productStatusFilter]);

  const filteredOrders = useMemo(() => {
    const q = orderSearch.trim().toLowerCase();
    return orders.filter((order) => {
      if (orderStatusFilter !== "ALL" && order.status !== orderStatusFilter) {
        return false;
      }
      if (!q) return true;
      return (
        order.id.toLowerCase().includes(q) ||
        order.userEmail.toLowerCase().includes(q) ||
        order.userName.toLowerCase().includes(q)
      );
    });
  }, [orders, orderSearch, orderStatusFilter]);

  const filteredUsers = useMemo(() => {
    const q = userSearch.trim().toLowerCase();
    return adminUsers.filter((u) => {
      if (userRoleFilter !== "ALL" && u.role !== userRoleFilter) return false;
      if (userStatusFilter !== "ALL" && u.status !== userStatusFilter) {
        return false;
      }
      if (!q) return true;
      return (
        u.name.toLowerCase().includes(q) || u.email.toLowerCase().includes(q)
      );
    });
  }, [adminUsers, userSearch, userRoleFilter, userStatusFilter]);

  const filteredEmails = useMemo(() => {
    const q = emailSearch.trim().toLowerCase();
    if (!q) return emails;
    return emails.filter(
      (e) =>
        e.recipient.toLowerCase().includes(q) ||
        e.subject.toLowerCase().includes(q) ||
        (e.source || "").toLowerCase().includes(q),
    );
  }, [emails, emailSearch]);

  const handleUploadImage = async (
    file: File | undefined,
    onUploaded: (url: string) => void,
    setUploading: (v: boolean) => void,
  ) => {
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      showToast("Please select an image file (JPEG, PNG, WebP, or GIF)", "error");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      showToast("Image exceeds 5MB limit", "error");
      return;
    }

    setUploading(true);
    try {
      const dataBase64 = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result || ""));
        reader.onerror = () => reject(new Error("Failed to read file"));
        reader.readAsDataURL(file);
      });

      const uploaded = await apiRequest<{ key: string; imageUrl: string }>(
        "/products/upload-image",
        {
          method: "POST",
          body: { contentType: file.type, dataBase64 },
          auth: true,
        },
      );

      onUploaded(uploaded.imageUrl);
      showToast("Image uploaded to MinIO", "success");
    } catch (error) {
      showToast(
        error instanceof ApiError ? error.message : "Failed to upload image",
        "error",
      );
    } finally {
      setUploading(false);
    }
  };

  const handleCreateProduct = async (e: FormEvent) => {
    e.preventDefault();
    try {
      await apiRequest("/products", {
        method: "POST",
        body: {
          sku,
          name,
          price: Number(price),
          imageUrl: imageUrl || undefined,
          description: description || undefined,
          status,
        },
        auth: true,
      });
      setSku("");
      setName("");
      setPrice("");
      setImageUrl("");
      setDescription("");
      showToast("Product created", "success");
      await loadAll();
    } catch (error) {
      showToast(
        error instanceof ApiError ? error.message : "Failed to create product",
        "error",
      );
    }
  };

  const openEditModal = (product: Product) => {
    setEditingProduct(product);
    setEditName(product.name);
    setEditPrice(String(product.price));
    setEditImageUrl(product.imageUrl || "");
    setEditDescription(product.description || "");
    setEditStatus(product.status);
  };

  const handleSaveEdit = async (e: FormEvent) => {
    e.preventDefault();
    if (!editingProduct) return;
    setSavingEdit(true);
    try {
      await apiRequest(`/products/${editingProduct.id}`, {
        method: "PUT",
        body: {
          name: editName,
          price: Number(editPrice),
          imageUrl: editImageUrl || null,
          description: editDescription,
          status: editStatus,
        },
        auth: true,
      });
      showToast("Product updated", "success");
      setEditingProduct(null);
      await loadAll();
    } catch (error) {
      showToast(
        error instanceof ApiError ? error.message : "Failed to update product",
        "error",
      );
    } finally {
      setSavingEdit(false);
    }
  };

  const handleAdjustStock = async (
    inventoryId: string,
    actionType: "In" | "Out",
  ) => {
    const qty = Number(stockQty[inventoryId] || "10");
    if (!Number.isInteger(qty) || qty <= 0) {
      showToast("Enter a positive integer quantity", "error");
      return;
    }

    try {
      await apiRequest(`/inventories/${inventoryId}`, {
        method: "PUT",
        body: { quantity: qty, actionType },
        auth: true,
      });
      showToast(
        `${actionType === "In" ? "Added +" : "Removed -"}${qty} stock`,
        "success",
      );
      setStockQty((prev) => ({ ...prev, [inventoryId]: "" }));
      await loadAll();
    } catch (error) {
      showToast(
        error instanceof ApiError ? error.message : "Failed to update stock",
        "error",
      );
    }
  };

  const handleInitInventory = async (product: Product) => {
    try {
      await apiRequest("/inventories", {
        method: "POST",
        body: { productId: product.id, sku: product.sku, quantity: 0 },
        auth: true,
      });
      showToast(`Inventory initialized for ${product.sku}`, "success");
      await loadAll();
    } catch (error) {
      showToast(
        error instanceof ApiError
          ? error.message
          : "Failed to initialize inventory",
        "error",
      );
    }
  };

  const handleViewCustomer = async (authUserId: string) => {
    setLoadingCustomer(true);
    try {
      const profile = await apiRequest<UserProfile>(
        `/users/${authUserId}?field=authUserId`,
        { auth: true },
      );
      setCustomerModal(profile);
    } catch (error) {
      showToast(
        error instanceof ApiError
          ? error.message
          : "Customer profile not found",
        "error",
      );
    } finally {
      setLoadingCustomer(false);
    }
  };

  const handleInspectInventory = async (inventoryId: string) => {
    setLoadingInventory(true);
    try {
      const details = await apiRequest<InventoryDetails>(
        `/inventories/${inventoryId}/details`,
        { auth: true },
      );
      setInventoryModal(details);
    } catch (error) {
      showToast(
        error instanceof ApiError
          ? error.message
          : "Failed to load inventory history",
        "error",
      );
    } finally {
      setLoadingInventory(false);
    }
  };

  const handleDeleteProduct = async (id: string) => {
    try {
      await apiRequest(`/products/${id}`, { method: "DELETE", auth: true });
      showToast("Product deleted", "info");
      await loadAll();
    } catch (error) {
      showToast(
        error instanceof ApiError ? error.message : "Failed to delete product",
        "error",
      );
    }
  };

  const handleOrderStatus = async (id: string, nextStatus: OrderStatus) => {
    try {
      await apiRequest(`/orders/${id}/status`, {
        method: "PATCH",
        body: { status: nextStatus },
        auth: true,
      });
      showToast(`Order marked ${nextStatus}`, "success");
      await loadAll();
    } catch (error) {
      showToast(
        error instanceof ApiError ? error.message : "Failed to update order",
        "error",
      );
    }
  };

  const handleUpdateUser = async (
    targetId: string,
    payload: { role?: Role; status?: AccountStatus; verified?: boolean },
  ) => {
    try {
      await apiRequest(`/auth/users/${targetId}`, {
        method: "PATCH",
        body: payload,
        auth: true,
      });
      showToast("User updated", "success");
      await loadAll();
    } catch (error) {
      showToast(
        error instanceof ApiError ? error.message : "Failed to update user",
        "error",
      );
    }
  };

  const handleSendEmail = async (e: FormEvent) => {
    e.preventDefault();
    setSendingEmail(true);
    try {
      await apiRequest("/emails/send", {
        method: "POST",
        body: {
          recipient: emailRecipient,
          subject: emailSubject,
          body: emailBody,
          source: "admin-console",
        },
        auth: true,
      });
      setEmailRecipient("");
      setEmailSubject("");
      setEmailBody("");
      showToast("Email sent", "success");
      await loadAll();
    } catch (error) {
      showToast(
        error instanceof ApiError ? error.message : "Failed to send email",
        "error",
      );
    } finally {
      setSendingEmail(false);
    }
  };

  if (authLoading || (user?.role === "ADMIN" && initialLoading)) {
    return <AdminPageSkeleton />;
  }

  if (!authLoading && (!user || user.role !== "ADMIN")) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-16 text-center sm:px-6">
        <p className="font-mono text-sm text-rose-400 mb-4">
          403 · ADMIN ACCESS REQUIRED
        </p>
        <Link
          href="/"
          className="inline-block rounded-xl border border-amber-500/40 bg-amber-500/15 px-5 py-2.5 font-mono text-xs text-amber-200"
        >
          ← BACK TO STORE
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="font-mono text-xs text-amber-400 mb-1">
            04 · CONTROL CONSOLE
          </p>
          <h1 className="text-3xl font-bold text-white">Admin Dashboard</h1>
        </div>

        <div className="flex flex-wrap gap-2 font-mono text-xs">
          {(["products", "orders", "users", "emails"] as const).map((key) => (
            <button
              key={key}
              onClick={() => setTab(key)}
              className={`rounded-xl border px-4 py-2 uppercase cursor-pointer ${
                tab === key
                  ? "border-amber-500/45 bg-amber-500/20 text-amber-200"
                  : "border-white/10 bg-white/5 text-slate-400 hover:text-white"
              }`}
            >
              {key}
            </button>
          ))}
        </div>
      </div>

      {/* Overview KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="card-surface rounded-2xl p-5">
          <div className="font-mono text-[11px] text-slate-400 mb-1">
            TOTAL REVENUE
          </div>
          <div className="font-mono text-2xl font-bold text-amber-300">
            ${metrics.revenue.toFixed(2)}
          </div>
        </div>
        <div className="card-surface rounded-2xl p-5">
          <div className="font-mono text-[11px] text-slate-400 mb-1">
            PENDING ORDERS
          </div>
          <div className="font-mono text-2xl font-bold text-rose-300">
            {metrics.pendingOrders}
          </div>
        </div>
        <div className="card-surface rounded-2xl p-5">
          <div className="font-mono text-[11px] text-slate-400 mb-1">
            TOTAL ORDERS
          </div>
          <div className="font-mono text-2xl font-bold text-white">
            {metrics.totalOrders}
          </div>
        </div>
        <div className="card-surface rounded-2xl p-5">
          <div className="font-mono text-[11px] text-slate-400 mb-1">
            ACTIVE PRODUCTS
          </div>
          <div className="font-mono text-2xl font-bold text-emerald-300">
            {metrics.publishedProducts} / {metrics.totalProducts}
          </div>
        </div>
      </div>

      {tab === "products" && (
        <div className="grid gap-8 lg:grid-cols-12">
          <form
            onSubmit={(e) => void handleCreateProduct(e)}
            className="card-surface rounded-2xl p-6 space-y-4 lg:col-span-4 self-start"
          >
            <div className="font-mono text-xs text-amber-400">NEW PRODUCT</div>
            <input
              type="text"
              required
              placeholder="SKU (e.g. NX-001)"
              value={sku}
              onChange={(e) => setSku(e.target.value)}
              className="w-full rounded-xl border border-white/10 bg-[#080a10] px-4 py-2 text-sm text-white"
            />
            <input
              type="text"
              required
              placeholder="Product Name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full rounded-xl border border-white/10 bg-[#080a10] px-4 py-2 text-sm text-white"
            />
            <input
              type="number"
              step="0.01"
              min="0"
              required
              placeholder="Price"
              value={price}
              onChange={(e) => setPrice(e.target.value)}
              className="w-full rounded-xl border border-white/10 bg-[#080a10] px-4 py-2 text-sm text-white"
            />
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <label className="font-mono text-[11px] text-slate-400">
                  PRODUCT IMAGE
                </label>
                <label className="rounded-lg border border-amber-500/35 bg-amber-500/10 px-2.5 py-1 font-mono text-[11px] text-amber-200 hover:bg-amber-500/20 cursor-pointer">
                  {uploadingCreateImage ? "UPLOADING..." : "UPLOAD FILE"}
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/gif"
                    disabled={uploadingCreateImage}
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      e.target.value = "";
                      void handleUploadImage(
                        file,
                        setImageUrl,
                        setUploadingCreateImage,
                      );
                    }}
                    className="hidden"
                  />
                </label>
              </div>
              <input
                type="text"
                placeholder="Or paste Image URL (e.g. /products/mech-keyboard.png)"
                value={imageUrl}
                onChange={(e) => setImageUrl(e.target.value)}
                className="w-full rounded-xl border border-white/10 bg-[#080a10] px-4 py-2 text-sm text-white"
              />
              {imageUrl && (
                <div className="flex items-center gap-3 rounded-xl border border-white/10 bg-[#080a10] p-2">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={imageUrl}
                    alt="Product preview"
                    className="h-12 w-12 rounded-lg object-cover border border-white/10"
                  />
                  <span className="truncate font-mono text-[11px] text-slate-400">
                    {imageUrl}
                  </span>
                </div>
              )}
            </div>
            <textarea
              placeholder="Description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={3}
              className="w-full rounded-xl border border-white/10 bg-[#080a10] px-4 py-2 text-sm text-white"
            />
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as ProductStatus)}
              className="w-full rounded-xl border border-white/10 bg-[#080a10] px-4 py-2 text-sm text-white"
            >
              <option value="PUBLISHED">PUBLISHED</option>
              <option value="DRAFT">DRAFT</option>
              <option value="UNLISTED">UNLISTED</option>
            </select>
            <button
              type="submit"
              className="glow-amber w-full rounded-xl border border-amber-500/45 bg-amber-500/20 py-2.5 font-mono text-xs font-semibold text-amber-100 cursor-pointer"
            >
              + CREATE PRODUCT
            </button>
          </form>

          <div className="space-y-3 lg:col-span-8">
            <div className="flex flex-col sm:flex-row gap-2.5 justify-between">
              <input
                type="text"
                value={productSearch}
                onChange={(e) => setProductSearch(e.target.value)}
                placeholder="Search products by name or SKU..."
                className="w-full sm:w-64 rounded-xl border border-white/10 bg-[#0d1018] px-4 py-2 text-sm text-white"
              />
              <div className="flex flex-wrap gap-1.5 font-mono text-[11px]">
                {(["ALL", "PUBLISHED", "DRAFT", "UNLISTED"] as const).map(
                  (st) => (
                    <button
                      key={st}
                      onClick={() => setProductStatusFilter(st)}
                      className={`rounded-lg border px-3 py-1.5 cursor-pointer ${
                        productStatusFilter === st
                          ? "border-amber-500/45 bg-amber-500/20 text-amber-200"
                          : "border-white/10 bg-white/5 text-slate-400"
                      }`}
                    >
                      {st}
                    </button>
                  ),
                )}
              </div>
            </div>

            {filteredProducts.map((product) => {
              const liveStock = product.inventoryId
                ? stockMap[product.inventoryId]
                : undefined;

              return (
              <div
                key={product.id}
                className="card-surface flex flex-col gap-4 rounded-2xl p-4"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2 font-mono text-[11px] text-amber-400">
                      <span>
                        {product.sku} • {product.status}
                      </span>
                      {liveStock !== undefined && (
                        <span
                          className={`rounded-full border px-2 py-0.5 text-[10px] ${
                            liveStock > 0
                              ? "border-emerald-500/35 bg-emerald-500/10 text-emerald-300"
                              : "border-rose-500/35 bg-rose-500/10 text-rose-300"
                          }`}
                        >
                          STOCK: {liveStock}
                        </span>
                      )}
                    </div>
                    <div className="text-base font-semibold text-white">
                      {product.name} — ${Number(product.price).toFixed(2)}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      onClick={() => openEditModal(product)}
                      className="rounded-lg border border-amber-500/35 bg-amber-500/10 px-3 py-1 font-mono text-xs text-amber-200 cursor-pointer"
                    >
                      EDIT
                    </button>
                    {product.inventoryId ? (
                      <button
                        disabled={loadingInventory}
                        onClick={() =>
                          void handleInspectInventory(product.inventoryId!)
                        }
                        className="rounded-lg border border-white/15 bg-white/5 px-3 py-1 font-mono text-xs text-slate-300 hover:text-white cursor-pointer"
                      >
                        STOCK LOG
                      </button>
                    ) : (
                      <button
                        onClick={() => void handleInitInventory(product)}
                        className="rounded-lg border border-emerald-500/35 bg-emerald-500/10 px-3 py-1 font-mono text-xs text-emerald-300 cursor-pointer"
                      >
                        + INIT INVENTORY
                      </button>
                    )}
                    <button
                      onClick={() => setDeletingProduct(product)}
                      className="rounded-lg border border-rose-500/35 bg-rose-500/10 px-3 py-1 font-mono text-xs text-rose-300 cursor-pointer"
                    >
                      DELETE
                    </button>
                  </div>
                </div>

                {product.inventoryId && (
                  <div className="flex flex-wrap items-center gap-2 border-t border-white/5 pt-3">
                    <span className="font-mono text-[11px] text-slate-400 mr-1">
                      ADJUST STOCK:
                    </span>
                    <input
                      type="number"
                      min={1}
                      placeholder="10"
                      value={stockQty[product.inventoryId] || ""}
                      onChange={(e) =>
                        setStockQty((prev) => ({
                          ...prev,
                          [product.inventoryId!]: e.target.value,
                        }))
                      }
                      className="w-20 rounded-lg border border-white/10 bg-[#080a10] px-2.5 py-1 font-mono text-xs text-white"
                    />
                    <button
                      onClick={() =>
                        void handleAdjustStock(product.inventoryId!, "In")
                      }
                      className="rounded-lg border border-emerald-500/35 bg-emerald-500/10 px-3 py-1 font-mono text-xs text-emerald-300 cursor-pointer"
                    >
                      + IN
                    </button>
                    <button
                      onClick={() =>
                        void handleAdjustStock(product.inventoryId!, "Out")
                      }
                      className="rounded-lg border border-orange-500/35 bg-orange-500/10 px-3 py-1 font-mono text-xs text-orange-300 cursor-pointer"
                    >
                      - OUT
                    </button>
                  </div>
                )}
              </div>
              );
            })}
          </div>
        </div>
      )}

      {tab === "orders" && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row gap-3 justify-between">
            <input
              type="text"
              value={orderSearch}
              onChange={(e) => setOrderSearch(e.target.value)}
              placeholder="Search by order ID, name, or email..."
              className="w-full sm:w-80 rounded-xl border border-white/10 bg-[#0d1018] px-4 py-2 text-sm text-white"
            />
            <div className="flex flex-wrap gap-1.5 font-mono text-[11px]">
              {(
                [
                  "ALL",
                  "PENDING",
                  "CONFIRMED",
                  "SHIPPED",
                  "DELIVERED",
                  "CANCELLED",
                ] as const
              ).map((st) => (
                <button
                  key={st}
                  onClick={() => setOrderStatusFilter(st)}
                  className={`rounded-lg border px-3 py-1.5 cursor-pointer ${
                    orderStatusFilter === st
                      ? "border-amber-500/45 bg-amber-500/20 text-amber-200"
                      : "border-white/10 bg-white/5 text-slate-400"
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-3">
            {filteredOrders.map((order) => {
              const expanded = expandedOrderId === order.id;
              return (
                <div
                  key={order.id}
                  className="card-surface rounded-2xl p-4 space-y-3"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                      <div className="font-mono text-xs text-amber-400">
                        {order.id} • {order.userEmail}
                      </div>
                      <div className="text-sm text-white">
                        {order.userName} — Total: $
                        {Number(order.grandTotal).toFixed(2)} (
                        {order.orderItems?.length || 0} items)
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        disabled={loadingCustomer}
                        onClick={() => void handleViewCustomer(order.userId)}
                        className="rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-1.5 font-mono text-xs text-amber-200 cursor-pointer"
                      >
                        CUSTOMER
                      </button>
                      <button
                        onClick={() =>
                          setExpandedOrderId(expanded ? null : order.id)
                        }
                        className="rounded-lg border border-white/10 bg-white/5 px-3 py-1.5 font-mono text-xs text-slate-300 cursor-pointer"
                      >
                        {expanded ? "HIDE ITEMS" : "VIEW ITEMS"}
                      </button>
                      <select
                        value={order.status}
                        onChange={(e) =>
                          void handleOrderStatus(
                            order.id,
                            e.target.value as OrderStatus,
                          )
                        }
                        className="rounded-xl border border-white/10 bg-[#080a10] px-3 py-1.5 font-mono text-xs text-white"
                      >
                        <option value="PENDING">PENDING</option>
                        <option value="CONFIRMED">CONFIRMED</option>
                        <option value="SHIPPED">SHIPPED</option>
                        <option value="DELIVERED">DELIVERED</option>
                        <option value="CANCELLED">CANCELLED</option>
                      </select>
                    </div>
                  </div>

                  {expanded && (
                    <div className="space-y-3 border-t border-white/10 pt-3">
                      {(order.shippingName ||
                        order.shippingAddress ||
                        order.shippingPhone ||
                        order.paymentMethod) && (
                        <div className="rounded-lg border border-white/5 bg-[#080a10] px-3 py-2.5 text-xs space-y-1">
                          <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-[10px] text-amber-400">
                            <span>SHIPPING SNAPSHOT</span>
                            <span className="text-emerald-300">
                              PAYMENT: {order.paymentMethod || "COD"}
                            </span>
                          </div>
                          {order.shippingName && (
                            <div className="text-slate-200 font-medium">
                              {order.shippingName}
                              {order.shippingPhone
                                ? ` · ${order.shippingPhone}`
                                : ""}
                            </div>
                          )}
                          {order.shippingAddress && (
                            <div className="text-slate-400">
                              {order.shippingAddress}
                            </div>
                          )}
                        </div>
                      )}
                      <div className="space-y-2">
                        {order.orderItems.map((item) => (
                          <div
                            key={item.id}
                            className="flex justify-between rounded-lg bg-[#080a10] px-3 py-2 text-xs"
                          >
                            <span className="text-slate-200">
                              {item.productName} ({item.sku}) × {item.quantity}
                            </span>
                            <span className="font-mono text-amber-300">
                              ${Number(item.total).toFixed(2)}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {orderMeta && orderMeta.totalPages > 1 && (
            <div className="flex items-center justify-center gap-3 pt-2 font-mono text-xs">
              <button
                disabled={orderPage <= 1}
                onClick={() => setOrderPage((p) => Math.max(1, p - 1))}
                className="rounded-lg border border-white/10 bg-white/5 px-4 py-2 text-slate-300 disabled:opacity-40 cursor-pointer"
              >
                ← PREV
              </button>
              <span className="text-slate-400">
                PAGE {orderMeta.page} / {orderMeta.totalPages}
              </span>
              <button
                disabled={orderPage >= orderMeta.totalPages}
                onClick={() => setOrderPage((p) => p + 1)}
                className="rounded-lg border border-white/10 bg-white/5 px-4 py-2 text-slate-300 disabled:opacity-40 cursor-pointer"
              >
                NEXT →
              </button>
            </div>
          )}
        </div>
      )}

      {tab === "users" && (
        <div className="space-y-4">
          <div className="flex flex-col lg:flex-row gap-3 justify-between">
            <input
              type="text"
              value={userSearch}
              onChange={(e) => setUserSearch(e.target.value)}
              placeholder="Search users by name or email..."
              className="w-full lg:w-72 rounded-xl border border-white/10 bg-[#0d1018] px-4 py-2 text-sm text-white"
            />
            <div className="flex flex-wrap gap-2">
              <div className="flex gap-1.5 font-mono text-[11px]">
                {(["ALL", "USER", "ADMIN"] as const).map((r) => (
                  <button
                    key={r}
                    onClick={() => setUserRoleFilter(r)}
                    className={`rounded-lg border px-3 py-1.5 cursor-pointer ${
                      userRoleFilter === r
                        ? "border-amber-500/45 bg-amber-500/20 text-amber-200"
                        : "border-white/10 bg-white/5 text-slate-400"
                    }`}
                  >
                    {r}
                  </button>
                ))}
              </div>
              <div className="flex flex-wrap gap-1.5 font-mono text-[11px]">
                {(
                  ["ALL", "ACTIVE", "PENDING", "SUSPENDED", "INACTIVE"] as const
                ).map((st) => (
                  <button
                    key={st}
                    onClick={() => setUserStatusFilter(st)}
                    className={`rounded-lg border px-3 py-1.5 cursor-pointer ${
                      userStatusFilter === st
                        ? "border-rose-500/45 bg-rose-500/20 text-rose-200"
                        : "border-white/10 bg-white/5 text-slate-400"
                    }`}
                  >
                    {st}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="space-y-3">
            {filteredUsers.length === 0 ? (
              <div className="card-surface rounded-2xl p-8 text-center font-mono text-xs text-slate-400">
                NO USERS FOUND
              </div>
            ) : (
              filteredUsers.map((u) => {
                const isSelf = u.id === user?.id;
                return (
                  <div
                    key={u.id}
                    className="card-surface flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-2xl p-4"
                  >
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-base font-semibold text-white">
                          {u.name}
                        </span>
                        {isSelf && (
                          <span className="rounded border border-amber-500/40 bg-amber-500/15 px-1.5 py-0.5 font-mono text-[9px] text-amber-300">
                            YOU
                          </span>
                        )}
                        <span
                          className={`rounded-full border px-2 py-0.5 font-mono text-[10px] ${
                            u.verified
                              ? "border-emerald-500/35 bg-emerald-500/10 text-emerald-300"
                              : "border-amber-500/35 bg-amber-500/10 text-amber-300"
                          }`}
                        >
                          {u.verified ? "VERIFIED" : "UNVERIFIED"}
                        </span>
                      </div>
                      <div className="font-mono text-xs text-slate-400 mt-0.5">
                        {u.email} • Joined{" "}
                        {new Date(u.createdAt).toLocaleDateString()}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        disabled={loadingCustomer}
                        onClick={() => void handleViewCustomer(u.id)}
                        className="rounded-lg border border-white/10 bg-white/5 px-3 py-1.5 font-mono text-xs text-slate-300 hover:text-white cursor-pointer"
                      >
                        PROFILE
                      </button>

                      {!u.verified && (
                        <button
                          onClick={() =>
                            void handleUpdateUser(u.id, {
                              verified: true,
                              status: "ACTIVE",
                            })
                          }
                          className="rounded-lg border border-emerald-500/35 bg-emerald-500/10 px-3 py-1.5 font-mono text-xs text-emerald-300 cursor-pointer"
                        >
                          VERIFY
                        </button>
                      )}

                      <select
                        disabled={isSelf}
                        value={u.role}
                        onChange={(e) =>
                          void handleUpdateUser(u.id, {
                            role: e.target.value as Role,
                          })
                        }
                        className="rounded-xl border border-white/10 bg-[#080a10] px-3 py-1.5 font-mono text-xs text-white disabled:opacity-50"
                      >
                        <option value="USER">USER</option>
                        <option value="ADMIN">ADMIN</option>
                      </select>

                      <select
                        disabled={isSelf}
                        value={u.status}
                        onChange={(e) =>
                          void handleUpdateUser(u.id, {
                            status: e.target.value as AccountStatus,
                          })
                        }
                        className="rounded-xl border border-white/10 bg-[#080a10] px-3 py-1.5 font-mono text-xs text-white disabled:opacity-50"
                      >
                        <option value="ACTIVE">ACTIVE</option>
                        <option value="PENDING">PENDING</option>
                        <option value="INACTIVE">INACTIVE</option>
                        <option value="SUSPENDED">SUSPENDED</option>
                      </select>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {userMeta && userMeta.totalPages > 1 && (
            <div className="flex items-center justify-center gap-3 pt-2 font-mono text-xs">
              <button
                disabled={userPage <= 1}
                onClick={() => setUserPage((p) => Math.max(1, p - 1))}
                className="rounded-lg border border-white/10 bg-white/5 px-4 py-2 text-slate-300 disabled:opacity-40 cursor-pointer"
              >
                ← PREV
              </button>
              <span className="text-slate-400">
                PAGE {userMeta.page} / {userMeta.totalPages}
              </span>
              <button
                disabled={userPage >= userMeta.totalPages}
                onClick={() => setUserPage((p) => p + 1)}
                className="rounded-lg border border-white/10 bg-white/5 px-4 py-2 text-slate-300 disabled:opacity-40 cursor-pointer"
              >
                NEXT →
              </button>
            </div>
          )}
        </div>
      )}

      {tab === "emails" && (
        <div className="grid gap-8 lg:grid-cols-12">
          <form
            onSubmit={(e) => void handleSendEmail(e)}
            className="card-surface rounded-2xl p-6 space-y-4 lg:col-span-4 self-start"
          >
            <div className="font-mono text-xs text-amber-400">SEND EMAIL</div>
            <input
              type="email"
              required
              placeholder="Recipient email"
              value={emailRecipient}
              onChange={(e) => setEmailRecipient(e.target.value)}
              className="w-full rounded-xl border border-white/10 bg-[#080a10] px-4 py-2 text-sm text-white"
            />
            <input
              type="text"
              required
              placeholder="Subject"
              value={emailSubject}
              onChange={(e) => setEmailSubject(e.target.value)}
              className="w-full rounded-xl border border-white/10 bg-[#080a10] px-4 py-2 text-sm text-white"
            />
            <textarea
              required
              rows={4}
              placeholder="Message body"
              value={emailBody}
              onChange={(e) => setEmailBody(e.target.value)}
              className="w-full rounded-xl border border-white/10 bg-[#080a10] px-4 py-2 text-sm text-white"
            />
            <button
              type="submit"
              disabled={sendingEmail}
              className="glow-amber w-full rounded-xl border border-amber-500/45 bg-amber-500/20 py-2.5 font-mono text-xs font-semibold text-amber-100 disabled:opacity-40 cursor-pointer"
            >
              {sendingEmail ? "SENDING..." : "SEND EMAIL →"}
            </button>
          </form>

          <div className="space-y-3 lg:col-span-8">
            <input
              type="text"
              value={emailSearch}
              onChange={(e) => setEmailSearch(e.target.value)}
              placeholder="Filter email logs by recipient, subject, or source..."
              className="w-full rounded-xl border border-white/10 bg-[#0d1018] px-4 py-2 text-sm text-white"
            />

            {filteredEmails.length === 0 ? (
              <div className="card-surface rounded-2xl p-8 text-center font-mono text-xs text-slate-400">
                NO EMAIL LOGS FOUND
              </div>
            ) : (
              filteredEmails.map((email) => (
                <div
                  key={email.id}
                  className="card-surface rounded-2xl p-4 space-y-1"
                >
                  <div className="flex items-center justify-between font-mono text-xs text-amber-400">
                    <span>{email.recipient}</span>
                    <span className="text-slate-500">{email.source}</span>
                  </div>
                  <div className="text-sm font-semibold text-white">
                    {email.subject}
                  </div>
                  <p className="text-xs text-slate-400 whitespace-pre-line">
                    {email.body}
                  </p>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* Edit Product Modal */}
      {editingProduct && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            onClick={() => setEditingProduct(null)}
            className="fixed inset-0 bg-black/70 backdrop-blur-sm"
          />
          <form
            onSubmit={(e) => void handleSaveEdit(e)}
            className="card-surface relative z-10 w-full max-w-md rounded-2xl p-6 space-y-4"
          >
            <div className="flex items-center justify-between">
              <span className="font-mono text-xs text-amber-400">
                EDIT PRODUCT · {editingProduct.sku}
              </span>
              <button
                type="button"
                onClick={() => setEditingProduct(null)}
                className="font-mono text-xs text-slate-400 hover:text-white cursor-pointer"
              >
                ✕
              </button>
            </div>

            <input
              type="text"
              required
              value={editName}
              onChange={(e) => setEditName(e.target.value)}
              className="w-full rounded-xl border border-white/10 bg-[#080a10] px-4 py-2 text-sm text-white"
            />
            <input
              type="number"
              step="0.01"
              min="0"
              required
              value={editPrice}
              onChange={(e) => setEditPrice(e.target.value)}
              className="w-full rounded-xl border border-white/10 bg-[#080a10] px-4 py-2 text-sm text-white"
            />
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <label className="font-mono text-[11px] text-slate-400">
                  PRODUCT IMAGE
                </label>
                <label className="rounded-lg border border-amber-500/35 bg-amber-500/10 px-2.5 py-1 font-mono text-[11px] text-amber-200 hover:bg-amber-500/20 cursor-pointer">
                  {uploadingEditImage ? "UPLOADING..." : "UPLOAD FILE"}
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/gif"
                    disabled={uploadingEditImage}
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      e.target.value = "";
                      void handleUploadImage(
                        file,
                        setEditImageUrl,
                        setUploadingEditImage,
                      );
                    }}
                    className="hidden"
                  />
                </label>
              </div>
              <input
                type="text"
                placeholder="Image URL"
                value={editImageUrl}
                onChange={(e) => setEditImageUrl(e.target.value)}
                className="w-full rounded-xl border border-white/10 bg-[#080a10] px-4 py-2 text-sm text-white"
              />
              {editImageUrl && (
                <div className="flex items-center gap-3 rounded-xl border border-white/10 bg-[#080a10] p-2">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={editImageUrl}
                    alt="Product preview"
                    className="h-12 w-12 rounded-lg object-cover border border-white/10"
                  />
                  <span className="truncate font-mono text-[11px] text-slate-400">
                    {editImageUrl}
                  </span>
                </div>
              )}
            </div>
            <textarea
              rows={3}
              value={editDescription}
              onChange={(e) => setEditDescription(e.target.value)}
              className="w-full rounded-xl border border-white/10 bg-[#080a10] px-4 py-2 text-sm text-white"
            />
            <select
              value={editStatus}
              onChange={(e) => setEditStatus(e.target.value as ProductStatus)}
              className="w-full rounded-xl border border-white/10 bg-[#080a10] px-4 py-2 text-sm text-white"
            >
              <option value="PUBLISHED">PUBLISHED</option>
              <option value="DRAFT">DRAFT</option>
              <option value="UNLISTED">UNLISTED</option>
            </select>

            <button
              type="submit"
              disabled={savingEdit}
              className="glow-amber w-full rounded-xl border border-amber-500/45 bg-amber-500/20 py-2.5 font-mono text-xs font-semibold text-amber-100 cursor-pointer"
            >
              {savingEdit ? "SAVING..." : "SAVE CHANGES"}
            </button>
          </form>
        </div>
      )}

      {/* Inventory History Modal */}
      {inventoryModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            onClick={() => setInventoryModal(null)}
            className="fixed inset-0 bg-black/70 backdrop-blur-sm"
          />
          <div className="card-surface relative z-10 w-full max-w-lg rounded-2xl p-6 space-y-4 max-h-[80vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <div>
                <div className="font-mono text-xs text-amber-400">
                  INVENTORY LOG · {inventoryModal.sku}
                </div>
                <div className="text-lg font-bold text-white">
                  Current Stock: {inventoryModal.quantity}
                </div>
              </div>
              <button
                onClick={() => setInventoryModal(null)}
                className="font-mono text-xs text-slate-400 hover:text-white cursor-pointer"
              >
                ✕
              </button>
            </div>

            <div className="space-y-2">
              {inventoryModal.histories?.length === 0 ? (
                <p className="font-mono text-xs text-slate-400">
                  No stock movements recorded.
                </p>
              ) : (
                inventoryModal.histories.map((entry) => (
                  <div
                    key={entry.id}
                    className="flex items-center justify-between rounded-xl border border-white/5 bg-[#080a10] px-4 py-2.5 font-mono text-xs"
                  >
                    <span
                      className={
                        entry.actionType === "In"
                          ? "text-emerald-400"
                          : "text-rose-400"
                      }
                    >
                      {entry.actionType === "In" ? "+" : "-"}
                      {entry.quantityChanged} ({entry.lastQuantity} →{" "}
                      {entry.newQuantity})
                    </span>
                    <span className="text-slate-500">
                      {new Date(entry.createdAt).toLocaleString()}
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
      {/* Customer Profile Modal */}
      {customerModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            onClick={() => setCustomerModal(null)}
            className="fixed inset-0 bg-black/70 backdrop-blur-sm"
          />
          <div className="card-surface relative z-10 w-full max-w-md rounded-2xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <span className="font-mono text-xs text-amber-400">
                CUSTOMER PROFILE
              </span>
              <button
                onClick={() => setCustomerModal(null)}
                className="font-mono text-xs text-slate-400 hover:text-white cursor-pointer"
              >
                ✕
              </button>
            </div>

            <div className="space-y-2.5 text-sm">
              <div className="flex justify-between border-b border-white/5 pb-2">
                <span className="text-slate-400">Name</span>
                <span className="font-medium text-white">
                  {customerModal.name}
                </span>
              </div>
              <div className="flex justify-between border-b border-white/5 pb-2">
                <span className="text-slate-400">Email</span>
                <span className="font-mono text-xs text-amber-300">
                  {customerModal.email}
                </span>
              </div>
              <div className="flex justify-between border-b border-white/5 pb-2">
                <span className="text-slate-400">Phone</span>
                <span className="font-mono text-xs text-white">
                  {customerModal.phone || "Not provided"}
                </span>
              </div>
              <div className="flex justify-between gap-4">
                <span className="text-slate-400 shrink-0">Address</span>
                <span className="text-right text-white">
                  {customerModal.address || "Not provided"}
                </span>
              </div>
            </div>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deletingProduct)}
        title="Delete product?"
        description={`This will permanently remove "${deletingProduct?.name || ""}" (${deletingProduct?.sku || ""}) from the catalog.`}
        confirmLabel="DELETE PRODUCT"
        onCancel={() => setDeletingProduct(null)}
        onConfirm={() => {
          if (!deletingProduct) return;
          const id = deletingProduct.id;
          setDeletingProduct(null);
          void handleDeleteProduct(id);
        }}
      />
    </div>
  );
}
