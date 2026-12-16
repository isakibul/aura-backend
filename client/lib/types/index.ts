export type Role = "USER" | "ADMIN";

export type AuthUser = {
  id: string;
  name: string;
  email: string;
  role: Role | string;
};

export type ProductStatus = "DRAFT" | "PUBLISHED" | "UNLISTED";

export type Product = {
  id: string;
  sku: string;
  name: string;
  description?: string | null;
  imageUrl?: string | null;
  price: number | string;
  status: ProductStatus;
  inventoryId?: string | null;
  stock?: number;
  createdAt?: string;
  updatedAt?: string;
};

export type PaginationMeta = {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
};

export type CartItem = {
  productId: string;
  inventoryId: string;
  quantity: number;
};

export type OrderStatus =
  | "PENDING"
  | "CONFIRMED"
  | "SHIPPED"
  | "DELIVERED"
  | "CANCELLED";

export type OrderItem = {
  id: string;
  productId: string;
  productName: string;
  sku: string;
  price: number | string;
  quantity: number;
  total: number | string;
};

export type Order = {
  id: string;
  cartSessionId?: string | null;
  userId: string;
  userName: string;
  userEmail: string;
  shippingName?: string | null;
  shippingPhone?: string | null;
  shippingAddress?: string | null;
  paymentMethod?: string;
  subtotal: number | string;
  tax: number | string;
  grandTotal: number | string;
  status: OrderStatus;
  createdAt: string;
  orderItems: OrderItem[];
};

export type UserProfile = {
  id: string;
  authUserId: string;
  name: string;
  email: string;
  address?: string | null;
  phone?: string | null;
  createdAt?: string;
  updatedAt?: string;
};

export type AccountStatus = "PENDING" | "ACTIVE" | "INACTIVE" | "SUSPENDED";

export type AdminUserRecord = {
  id: string;
  name: string;
  email: string;
  role: Role;
  status: AccountStatus;
  verified: boolean;
  createdAt: string;
  updatedAt?: string;
};

export type EmailRecord = {
  id: string;
  recipient: string;
  subject: string;
  body: string;
  source?: string | null;
  sentAt?: string;
  createdAt?: string;
};
