import { api } from "@/lib/api";
import type { UserProfile } from "./types";

export const getProfile = () => api<UserProfile>("/users/me");
export const updateProfile = (input: { name?: string; phone?: string }) =>
  api<UserProfile>("/users/me", { method: "PATCH", body: JSON.stringify(input) });
