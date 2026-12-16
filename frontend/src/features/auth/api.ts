import { api } from "@/lib/api";
import type { RegisterInput, Session } from "./types";

export const login = (identifier: string, password: string) => {
  const trimmed = identifier.trim();
  const identity = trimmed.includes("@") ? { email: trimmed } : { username: trimmed };
  return api<Session>("/auth/login", { method: "POST", body: JSON.stringify({ ...identity, password }) });
};

export const register = (input: RegisterInput) =>
  api<{ message: string; email: string }>("/auth/register", { method: "POST", body: JSON.stringify(input) });

export const loginWithGoogle = (credential: string) =>
  api<Session>("/auth/google", { method: "POST", body: JSON.stringify({ credential }) });

export const verifyEmail = (token: string) =>
  api<{ message: string }>("/auth/verify-email", { method: "POST", body: JSON.stringify({ token }) });

export const resendVerification = (email: string) =>
  api<{ message: string }>("/auth/resend-verification", { method: "POST", body: JSON.stringify({ email }) });

export const changePassword = (currentPassword: string, newPassword: string) =>
  api<{ message: string }>("/auth/change-password", {
    method: "POST",
    body: JSON.stringify({ currentPassword, newPassword }),
  });

export const requestPasswordReset = (email: string) =>
  api<{ message: string }>("/auth/forgot-password", { method: "POST", body: JSON.stringify({ email }) });

export const verifyPasswordResetOtp = (email: string, code: string) =>
  api<{ verified: boolean }>("/auth/verify-reset-otp", { method: "POST", body: JSON.stringify({ email, code }) });

export const resetPassword = (email: string, code: string, password: string) =>
  api<{ message: string }>("/auth/reset-password", { method: "POST", body: JSON.stringify({ email, code, password }) });
