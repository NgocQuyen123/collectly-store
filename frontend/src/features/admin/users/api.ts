import { api, downloadFile } from "@/lib/api";
import { toQuery } from "../hooks/useAdminList";
import type { StaffPermission } from "../shell/admin-permissions";
import type { AdminUser, ResetPasswordResult, StaffInput, StaffProfileInput, UserPage, UserStatus } from "./types";

export const getUsers = (filters: { role: string; status: string; search: string }, page: number) =>
  api<UserPage>(`/admin/users?${toQuery({ ...filters, page })}`);

export const getUser = (id: string) => api<AdminUser>(`/admin/users/${id}`);

export const setUserStatus = (id: string, status: UserStatus, reason?: string) =>
  api<AdminUser>(`/admin/users/${id}/status`, { method: "PATCH", body: JSON.stringify({ status, reason }) });

export const createStaff = (input: StaffInput) =>
  api<AdminUser>("/admin/users/staff", { method: "POST", body: JSON.stringify(input) });

export const updatePermissions = (id: string, permissions: StaffPermission[]) =>
  api<AdminUser>(`/admin/users/${id}/permissions`, { method: "PATCH", body: JSON.stringify({ permissions }) });

export const updateStaff = (id: string, input: StaffProfileInput) =>
  api<AdminUser>(`/admin/users/${id}/staff`, { method: "PATCH", body: JSON.stringify(input) });

/** Bỏ trống `password` → hệ thống tạo mật khẩu tạm và trả về một lần. */
export const resetStaffPassword = (id: string, password?: string) =>
  api<ResetPasswordResult>(`/admin/users/${id}/reset-password`, {
    method: "POST",
    body: JSON.stringify(password ? { password } : {}),
  });

/** File Excel khách hàng theo bộ lọc hiện tại. */
export const exportCustomers = (filters: { status: string; search: string }) =>
  downloadFile(
    `/admin/customer-export?${toQuery(filters)}`,
    `khach-hang-${new Date().toISOString().slice(0, 10)}.xlsx`,
  );
