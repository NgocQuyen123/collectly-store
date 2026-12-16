import { api } from "@/lib/api";
import { toQuery } from "../hooks/useAdminList";
import type { StaffPermission } from "../shell/admin-permissions";
import type { AdminUser, StaffInput, UserPage, UserStatus } from "./types";

export const getUsers = (filters: { role: string; status: string; search: string }, page: number) =>
  api<UserPage>(`/admin/users?${toQuery({ ...filters, page })}`);

export const getUser = (id: string) => api<AdminUser>(`/admin/users/${id}`);

export const setUserStatus = (id: string, status: UserStatus, reason?: string) =>
  api<AdminUser>(`/admin/users/${id}/status`, { method: "PATCH", body: JSON.stringify({ status, reason }) });

export const createStaff = (input: StaffInput) => api<AdminUser>("/admin/users/staff", { method: "POST", body: JSON.stringify(input) });

export const updatePermissions = (id: string, permissions: StaffPermission[]) =>
  api<AdminUser>(`/admin/users/${id}/permissions`, { method: "PATCH", body: JSON.stringify({ permissions }) });
