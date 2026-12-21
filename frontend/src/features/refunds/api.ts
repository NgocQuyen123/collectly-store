import { api } from "@/lib/api";
import type { Refund } from "./types";

export const getMyRefunds = () => api<Refund[]>("/refunds/me");
