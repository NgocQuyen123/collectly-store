import { api } from "@/lib/api";
import type { StoreProfile } from "./types";

export const getStoreProfile = () => api<StoreProfile>("/store-profile");

export const updateStoreProfile = (profile: StoreProfile) =>
  api<StoreProfile>("/admin/store-profile", { method: "PUT", body: JSON.stringify(profile) });
