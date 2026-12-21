"use client";

import { useSearchParams } from "next/navigation";
import { useApiQuery } from "@/lib/use-api-query";
import { verifyEmail } from "../api";

// Token chỉ dùng được một lần: gom các lần gọi (React dev chạy effect hai lần) về cùng một request.
const requests = new Map<string, ReturnType<typeof verifyEmail>>();
function verifyOnce(token: string) {
  const existing = requests.get(token);
  if (existing) return existing;
  const request = verifyEmail(token);
  requests.set(token, request);
  return request;
}

/** Xác thực email từ liên kết trong thư (UC01 bước 6). */
export function useVerifyEmail() {
  const token = useSearchParams().get("token") ?? "";
  const result = useApiQuery(token ? `verify:${token}` : null, () => verifyOnce(token));
  return { token, message: result.data?.message, error: result.error };
}
