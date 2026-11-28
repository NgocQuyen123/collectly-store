function withApiPrefix(configuredUrl: string) {
  const url = configuredUrl.replace(/\/+$/, "");
  return url.endsWith("/api") ? url : `${url}/api`;
}

// Product, account, auth, and admin requests use the local backend during development.
const API_URL = withApiPrefix(process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000");
// Payment creation/status can use the public tunnel independently from ordinary API traffic.
const PAYMENT_API_URL = withApiPrefix(process.env.NEXT_PUBLIC_PAYMENT_API_URL ?? process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000");

async function requestApi<T>(baseUrl: string, path: string, init: RequestInit, authenticated: boolean): Promise<T> {
  const token = authenticated && typeof window !== "undefined" ? localStorage.getItem("collectly-token") : null;
  const headers = new Headers(init.headers);
  if (init.body !== undefined && !headers.has("Content-Type")) headers.set("Content-Type", "application/json");
  if (token && !headers.has("Authorization")) headers.set("Authorization", `Bearer ${token}`);
  const response = await fetch(`${baseUrl}${path}`, {
    ...init,
    headers,
    cache: "no-store",
  });
  if (!response.ok) {
    const body = await response.json().catch(() => null);
    const message = Array.isArray(body?.message) ? body.message.join(", ") : body?.message;
    throw new Error(message ?? "Không thể kết nối máy chủ. Hãy kiểm tra backend và thử lại.");
  }
  return response.json() as Promise<T>;
}

/** Requests for ordinary local application data. */
export const api = <T>(path: string, init: RequestInit = {}) =>
  requestApi<T>(API_URL, path, init, true);

/** Authenticated requests for creating online payments through the public backend tunnel. */
export const paymentApi = <T>(path: string, init: RequestInit = {}) =>
  requestApi<T>(PAYMENT_API_URL, path, init, true);

/** Public payment status polling; omitting auth avoids an unnecessary CORS preflight. */
export const publicPaymentApi = <T>(path: string, init: RequestInit = {}) =>
  requestApi<T>(PAYMENT_API_URL, path, init, false);
