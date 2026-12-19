import { api } from "@/lib/api";
import type { LoginResult, RegisterInput, RegisterResult, Session } from "./types";

/** Trả phiên, hoặc `LoginChallenge` nếu tài khoản quản trị/nhân viên cần nhập mã gửi qua email. */
export const login = (identifier: string, password: string) => {
  const trimmed = identifier.trim();
  const identity = trimmed.includes("@") ? { email: trimmed } : { username: trimmed };
  return api<LoginResult>("/auth/login", { method: "POST", body: JSON.stringify({ ...identity, password }) });
};

export const register = (input: RegisterInput) =>
  api<RegisterResult>("/auth/register", { method: "POST", body: JSON.stringify(input) });

export const loginWithFacebook = (accessToken: string) =>
  api<LoginResult>("/auth/facebook", { method: "POST", body: JSON.stringify({ accessToken }) });

export const loginWithGoogle = (credential: string) =>
  api<LoginResult>("/auth/google", { method: "POST", body: JSON.stringify({ credential }) });

/** Bước 2 của xác thực 2 lớp: mã 6 số đúng → cấp phiên. */
export const verifyLoginCode = (challengeId: string, code: string) =>
  api<Session>("/auth/login/verify-code", { method: "POST", body: JSON.stringify({ challengeId, code }) });

export const resendLoginCode = (challengeId: string) =>
  api<{ email: string; expiresInSeconds: number }>("/auth/login/resend-code", {
    method: "POST",
    body: JSON.stringify({ challengeId }),
  });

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
