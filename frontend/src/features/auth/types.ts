import type { SessionUser } from "@/lib/auth-storage";

export type Session = {
  accessToken: string;
  user: SessionUser;
};
