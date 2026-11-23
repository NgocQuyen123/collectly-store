import { api } from "@/lib/api";
import type { Session } from "./types";

export const login = (identifier: string, password: string) => {
  const trimmedIdentifier = identifier.trim();
  const identity = trimmedIdentifier.includes("@") ? { email: trimmedIdentifier } : { username: trimmedIdentifier };
  return api<Session>("/auth/login", { method: "POST", body: JSON.stringify({ ...identity, password }) });
};

export const register = (name: string, identifier: string, password: string) => {
  const trimmedIdentifier = identifier.trim();
  const identity = trimmedIdentifier.includes("@") ? { email: trimmedIdentifier } : { username: trimmedIdentifier };
  return api<Session>("/auth/register", { method: "POST", body: JSON.stringify({ name, ...identity, password }) });
};

export const registerWithGoogle = (credential: string) =>
  api<Session>("/auth/google/register", { method: "POST", body: JSON.stringify({ credential }) });

export const requestPasswordReset = (email: string) =>
  api<{ message: string }>("/auth/forgot-password", { method: "POST", body: JSON.stringify({ email }) });

export const verifyPasswordResetOtp = (email: string, code: string) =>
  api<{ verified: boolean }>("/auth/verify-reset-otp", { method: "POST", body: JSON.stringify({ email, code }) });

export const resetPassword = (email: string, code: string, password: string) =>
  api<{ message: string }>("/auth/reset-password", { method: "POST", body: JSON.stringify({ email, code, password }) });
