import { api, uploadFile } from "@/lib/api";
import type { AddressInput, UserAddress, UserProfile } from "./types";

export const getProfile = () => api<UserProfile>("/users/me");

export const updateProfile = (input: { name?: string; phone?: string }) =>
  api<UserProfile>("/users/me", { method: "PATCH", body: JSON.stringify(input) });

export const uploadAvatar = (file: File) => uploadFile<UserProfile>("/users/me/avatar", file, "Không tải được ảnh đại diện.");

export const getAddresses = () => api<UserAddress[]>("/users/me/addresses");

export const getDefaultAddress = () => api<UserAddress | null>("/users/me/addresses/default");

export const addAddress = (input: AddressInput) =>
  api<UserAddress[]>("/users/me/addresses", { method: "POST", body: JSON.stringify(input) });

export const updateAddress = (id: string, input: AddressInput) =>
  api<UserAddress[]>(`/users/me/addresses/${id}`, { method: "PATCH", body: JSON.stringify(input) });

export const setDefaultAddress = (id: string) =>
  api<UserAddress[]>(`/users/me/addresses/${id}/default`, { method: "PATCH" });

export const deleteAddress = (id: string) => api<UserAddress[]>(`/users/me/addresses/${id}`, { method: "DELETE" });
