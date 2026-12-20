import { api } from "@/lib/api";
import type { AdminBadgeKey } from "./admin-navigation";

/** Số việc cần xử lý ở từng mục menu (server chỉ đếm mục mà tài khoản có quyền, mục khác = 0). */
export const getNavBadges = () => api<Record<AdminBadgeKey, number>>("/admin/nav-badges");
