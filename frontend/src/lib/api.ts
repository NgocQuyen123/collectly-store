import { getToken } from "./auth-storage";

function withApiPrefix(configuredUrl: string) {
  const url = configuredUrl.replace(/\/+$/, "");
  return url.endsWith("/api") ? url : `${url}/api`;
}

// Product, account, auth, and admin requests use the local backend during development.
const API_URL = withApiPrefix(process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000");
// Payment creation/status can use the public tunnel independently from ordinary API traffic.
const PAYMENT_API_URL = withApiPrefix(
  process.env.NEXT_PUBLIC_PAYMENT_API_URL ?? process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000",
);

const DEFAULT_ERROR = "Không thể kết nối máy chủ. Hãy kiểm tra backend và thử lại.";

type ApiOptions = RequestInit & {
  /** Thông báo khi backend không trả message lỗi. */
  fallbackError?: string;
};

async function requestApi<T>(
  baseUrl: string,
  path: string,
  { fallbackError = DEFAULT_ERROR, ...init }: ApiOptions,
  authenticated: boolean,
): Promise<T> {
  const token = authenticated ? getToken() : null;
  const headers = new Headers(init.headers);
  // FormData tự đặt Content-Type kèm boundary; chỉ gắn JSON cho body thường.
  const isFormData = typeof FormData !== "undefined" && init.body instanceof FormData;
  if (init.body !== undefined && !isFormData && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }
  if (token && !headers.has("Authorization")) headers.set("Authorization", `Bearer ${token}`);

  const response = await fetch(`${baseUrl}${path}`, {
    ...init,
    headers,
    cache: "no-store",
  });
  if (!response.ok) {
    const body = await response.json().catch(() => null);
    const message = Array.isArray(body?.message) ? body.message.join(", ") : body?.message;
    throw new Error(message ?? fallbackError);
  }
  return response.json() as Promise<T>;
}

/** Requests for ordinary local application data. */
export const api = <T>(path: string, init: ApiOptions = {}) => requestApi<T>(API_URL, path, init, true);

/** Authenticated requests for creating online payments through the public backend tunnel. */
export const paymentApi = <T>(path: string, init: ApiOptions = {}) => requestApi<T>(PAYMENT_API_URL, path, init, true);

/** Public payment status polling; omitting auth avoids an unnecessary CORS preflight. */
export const publicPaymentApi = <T>(path: string, init: ApiOptions = {}) =>
  requestApi<T>(PAYMENT_API_URL, path, init, false);

/** Upload một file qua multipart/form-data (field `file`). */
export function uploadFile<T>(path: string, file: File, fallbackError?: string) {
  const body = new FormData();
  body.append("file", file);
  return api<T>(path, { method: "POST", body, fallbackError });
}
