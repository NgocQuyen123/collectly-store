import { api } from "@/lib/api";
import type { Product } from "@/features/products/types";
import type { Category } from "@/features/categories/types";

export type AdminProductVariantPayload = {
  sku: string;
  price: number;
  stock: number;
  options?: Record<string, string>;
  color: {
    name: string;
    hex: string;
    images: { url: string; alt?: string }[];
  };
};

export type CreateProductPayload = {
  name: string;
  slug: string;
  categoryId: string;
  description?: string;
  isActive?: boolean;
  variants: AdminProductVariantPayload[];
};

export type UpdateProductPayload = Partial<CreateProductPayload>;

export type NewProduct = CreateProductPayload;

export type NewCategory = {
  name: string;
  slug: string;
  image?: string;
  order?: number;
};

export type AdminAccount = {
  _id?: string;
  id?: string;
  name: string;
  email?: string;
  username?: string;
  role: "customer" | "admin";
  createdAt?: string;
};

export type AdminOrder = {
  _id: string;
  code?: string;
  userId: string;
  items: {
    productId: string;
    sku: string;
    name: string;
    price: number;
    quantity: number;
    color?: string;
    storage?: string;
    image?: string;
  }[];
  shippingAddress: { receiver: string; phone: string; detail: string };
  totalPrice: number;
  status: string;
  paymentMethod: string;
  paymentStatus: "pending" | "paid" | "expired" | string;
  createdAt: string;
  updatedAt?: string;
  expiresAt?: string;
  paidAt?: string;
  sepayTransactionId?: string;
  referenceCode?: string;
  receivedAmount?: number;
  manualReview?: boolean;
  manualReviewReason?: string;
  source?: string;
};

export type AdminOrdersResponse = {
  data: AdminOrder[];
  total: number;
  page: number;
  limit: number;
};

/** Lấy danh sách sản phẩm quản trị với bộ lọc (mặc định includeInactive=true). */
export const getAdminProducts = (params?: {
  categoryId?: string;
  search?: string;
  includeInactive?: boolean;
}) => {
  const query = new URLSearchParams();
  query.set(
    "includeInactive",
    params?.includeInactive !== undefined ? String(params.includeInactive) : "true",
  );
  if (params?.categoryId) query.set("categoryId", params.categoryId);
  if (params?.search) query.set("search", params.search);
  return api<Product[]>(`/products?${query.toString()}`);
};

/** Lấy chi tiết một sản phẩm cho trang chỉnh sửa. */
export const getAdminProduct = (id: string) => api<Product>(`/products/${id}`);

/** Lấy danh sách danh mục hiện có. */
export const getAdminCategories = () => api<Category[]>("/categories");

/** Tạo sản phẩm mới với schema chuẩn MongoDB. */
export const createAdminProduct = (product: CreateProductPayload) =>
  api<Product>("/products", { method: "POST", body: JSON.stringify(product) });

/** Cập nhật sản phẩm theo id. */
export const updateAdminProduct = (id: string, product: UpdateProductPayload) =>
  api<Product>(`/products/${id}`, { method: "PATCH", body: JSON.stringify(product) });

/** Xóa sản phẩm bằng API đã được backend giới hạn cho admin. */
export const deleteAdminProduct = (id: string) =>
  api<{ deleted: boolean; message?: string }>(`/products/${id}`, { method: "DELETE" });

const configuredApiUrl = (process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000").replace(/\/+$/, "");
const API_URL = configuredApiUrl.endsWith("/api") ? configuredApiUrl : `${configuredApiUrl}/api`;

/** Tải file ảnh lên Cloudinary qua POST /products/upload mà không ghi đè Content-Type. */
export async function uploadAdminProductImage(file: File): Promise<{ url: string; publicId: string }> {
  const token = typeof window === "undefined" ? null : localStorage.getItem("collectly-token");
  const formData = new FormData();
  formData.append("file", file);

  const response = await fetch(`${API_URL}/products/upload`, {
    method: "POST",
    headers: {
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: formData,
  });

  if (!response.ok) {
    const body = await response.json().catch(() => null);
    const message = Array.isArray(body?.message) ? body.message.join(", ") : body?.message;
    throw new Error(message ?? "Không thể tải ảnh lên Cloudinary. Hãy kiểm tra kết nối.");
  }

  return response.json();
}

/** Tải ảnh danh mục lên Cloudinary bằng token admin và FormData. */
export async function uploadAdminCategoryImage(file: File): Promise<{ url: string; publicId: string }> {
  const token = typeof window === "undefined" ? null : localStorage.getItem("collectly-token");
  const formData = new FormData();
  formData.append("file", file);

  const response = await fetch(`${API_URL}/categories/upload`, {
    method: "POST",
    headers: {
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: formData,
  });

  if (!response.ok) {
    const body = await response.json().catch(() => null);
    const message = Array.isArray(body?.message) ? body.message.join(", ") : body?.message;
    throw new Error(message ?? "Không thể tải ảnh lên Cloudinary. Hãy kiểm tra kết nối.");
  }

  return response.json();
}

/** Tạo danh mục mới bằng API đã được backend giới hạn cho admin. */
export const createAdminCategory = (category: NewCategory) =>
  api<Category>("/categories", { method: "POST", body: JSON.stringify(category) });

/** Cập nhật danh mục bằng API chỉ dành cho admin. */
export const updateAdminCategory = (id: string, category: NewCategory) =>
  api<Category>(`/categories/${id}`, { method: "PATCH", body: JSON.stringify(category) });

/** Xóa danh mục bằng API đã được backend giới hạn cho admin. */
export const deleteAdminCategory = (id: string) =>
  api<{ deleted: boolean }>(`/categories/${id}`, { method: "DELETE" });

/** Lấy toàn bộ tài khoản; backend chỉ trả dữ liệu này cho admin đã đăng nhập. */
export const getAdminAccounts = () => api<AdminAccount[]>("/users");

/** Lấy danh sách đơn hàng phân trang, chỉ dành cho quản trị viên đã đăng nhập. */
export const getAdminOrders = (params?: {
  search?: string;
  paymentStatus?: string;
  status?: string;
  page?: number;
  limit?: number;
}) => {
  const query = new URLSearchParams();
  if (params?.search) query.set("search", params.search);
  if (params?.paymentStatus) query.set("paymentStatus", params.paymentStatus);
  if (params?.status) query.set("status", params.status);
  if (params?.page) query.set("page", String(params.page));
  if (params?.limit) query.set("limit", String(params.limit));
  return api<AdminOrdersResponse>(`/admin/orders?${query.toString()}`);
};

/** Xóa các tài khoản đã chọn; API loại trừ tài khoản admin đang thao tác. */
export const deleteAdminAccounts = (ids: string[]) =>
  api<{ acknowledged: boolean; deletedCount: number }>("/users/bulk", {
    method: "DELETE",
    body: JSON.stringify({ ids }),
  });

/** Cập nhật vai trò của một tài khoản qua API chỉ dành cho admin. */
export const updateAdminAccountRole = (id: string, role: "customer" | "admin") =>
  api<AdminAccount>(`/users/${id}/role`, { method: "PATCH", body: JSON.stringify({ role }) });

/** Tạo tài khoản mới qua endpoint được bảo vệ bằng JWT và quyền admin. */
export const createAdminAccount = (account: {
  name: string;
  email?: string;
  username?: string;
  password: string;
  role: "customer" | "admin";
}) =>
  api<AdminAccount>("/auth/admin/accounts", {
    method: "POST",
    body: JSON.stringify(account),
  });
