import type { UserAddress } from "@/features/users/types";
import type { StaffPermission } from "../shell/admin-permissions";

export type UserRole = "customer" | "staff" | "admin";
export type UserStatus = "active" | "locked";

export type AdminUser = {
  _id: string;
  name: string;
  email?: string;
  username?: string;
  phone?: string;
  avatar?: string;
  role: UserRole;
  permissions: StaffPermission[];
  status: UserStatus;
  lockReason?: string;
  lockedAt?: string;
  emailVerified?: boolean;
  createdAt: string;
  addresses?: UserAddress[];
};

export type UserPage = { data: AdminUser[]; total: number; page: number; limit: number };

export type StaffInput = { name: string; email: string; password: string; permissions: StaffPermission[] };

/** Sửa thông tin nhân viên: chỉ gửi trường đã đổi. */
export type StaffProfileInput = { name?: string; email?: string; phone?: string };

/** `temporaryPassword` chỉ có khi hệ thống tự tạo mật khẩu (hiện một lần). */
export type ResetPasswordResult = { message: string; temporaryPassword?: string };

export const ROLE_TEXT: Record<UserRole, string> = {
  customer: "Khách hàng",
  staff: "Nhân viên",
  admin: "Quản trị viên",
};

export const LOCK_REASONS = [
  "Vi phạm chính sách mua hàng",
  "Nghi ngờ gian lận / đặt hàng ảo",
  "Theo yêu cầu của khách hàng",
  "Spam / quấy rối",
];
