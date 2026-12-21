import type { SessionUser } from "@/lib/auth-storage";

export type Session = {
  accessToken: string;
  user: SessionUser;
};

/** Tài khoản quản trị/nhân viên khi bật xác thực 2 lớp: chưa có phiên, phải nhập mã 6 số gửi qua email. */
export type LoginChallenge = {
  twoFactorRequired: true;
  challengeId: string;
  /** Email đã che bớt, vd `ad***@gmail.com`. */
  email: string;
  expiresInSeconds: number;
};

export type LoginResult = Session | LoginChallenge;

export const isLoginChallenge = (result: LoginResult): result is LoginChallenge =>
  "twoFactorRequired" in result && result.twoFactorRequired === true;

export type RegisterInput = { name: string; email: string; phone: string; password: string };

export type RegisterResult = {
  message: string;
  email: string;
  verificationEmailSent: boolean;
};
