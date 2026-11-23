import { api } from "@/lib/api";
import type { Product } from "@/features/products/types";
import type { Category } from "@/features/categories/types";

export type NewProduct = {
  name: string;
  slug: string;
  categoryId: string;
  description: string;
  variants: { sku: string; price: number; stock: number }[];
};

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

/** Lấy danh sách sản phẩm đang hiển thị để quản trị viên theo dõi. */
export const getAdminProducts = () => api<Product[]>("/products");

/** Lấy danh sách danh mục hiện có. */
export const getAdminCategories = () => api<Category[]>("/categories");

/** Tạo sản phẩm mới bằng API đã được backend giới hạn cho admin. */
export const createAdminProduct = (product: NewProduct) =>
  api<Product>("/products", { method: "POST", body: JSON.stringify(product) });

/** Xóa sản phẩm bằng API đã được backend giới hạn cho admin. */
export const deleteAdminProduct = (id: string) =>
  api<{ deleted: boolean }>(`/products/${id}`, { method: "DELETE" });

/** Tạo danh mục mới bằng API đã được backend giới hạn cho admin. */
export const createAdminCategory = (category: NewCategory) =>
  api<Category>("/categories", { method: "POST", body: JSON.stringify(category) });

/** Xóa danh mục bằng API đã được backend giới hạn cho admin. */
export const deleteAdminCategory = (id: string) =>
  api<{ deleted: boolean }>(`/categories/${id}`, { method: "DELETE" });

/** Lấy toàn bộ tài khoản; backend chỉ trả dữ liệu này cho admin đã đăng nhập. */
export const getAdminAccounts = () => api<AdminAccount[]>("/users");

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
}) => api<AdminAccount>("/auth/admin/accounts", { method: "POST", body: JSON.stringify(account) });
