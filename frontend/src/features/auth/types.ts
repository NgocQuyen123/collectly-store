import type { SessionUser } from "@/lib/auth-storage";

export type Session = {
  accessToken: string;
  user: SessionUser;
};

export type RegisterInput = { name: string; email: string; phone: string; password: string };

export type RegisterResult = {
  message: string;
  email: string;
  verificationEmailSent: boolean;
};
