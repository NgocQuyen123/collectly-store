import { api } from "@/lib/api";
import type { Session } from "./types";

export const login = (email: string, password: string) =>
  api<Session>("/auth/login", { method: "POST", body: JSON.stringify({ email, password }) });

export const register = (name: string, email: string, password: string) =>
  api<Session>("/auth/register", { method: "POST", body: JSON.stringify({ name, email, password }) });
