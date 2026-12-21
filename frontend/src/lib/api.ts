import { clearSession, getToken, sessionScope } from "./auth-storage";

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

/** Lỗi từ backend kèm mã HTTP và `code` (vd: EMAIL_NOT_VERIFIED) để UI xử lý riêng. */
export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly code?: string,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

/**
 * Đã gửi token mà backend trả 401 → token hết hạn/không hợp lệ (token sống 24 giờ).
 * Xoá phiên để header và trang admin biết là đã đăng xuất (useAdminGuard chuyển về /admin/login).
 */
function expireSessionOn401(response: Response, token: string | null, scope: ReturnType<typeof sessionScope>) {
  if (response.status === 401 && token && getToken(scope) === token) clearSession(scope);
}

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
  const scope = sessionScope();
  const token = authenticated ? getToken(scope) : null;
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
    expireSessionOn401(response, token, scope);
    const body = await response.json().catch(() => null);
    const message = Array.isArray(body?.message) ? body.message.join(", ") : body?.message;
    throw new ApiError(
      message ?? fallbackError,
      response.status,
      typeof body?.code === "string" ? body.code : undefined,
    );
  }
  const text = await response.text();
  return (text ? JSON.parse(text) : null) as T;
}

/** Requests for ordinary local application data. */
export const api = <T>(path: string, init: ApiOptions = {}) => requestApi<T>(API_URL, path, init, true);

/** Authenticated requests for creating online payments through the public backend tunnel. */
export const paymentApi = <T>(path: string, init: ApiOptions = {}) => requestApi<T>(PAYMENT_API_URL, path, init, true);

/**
 * Public payment status polling (no auth, so no CORS preflight). Deliberately uses the ordinary API URL, not the
 * payment tunnel: a free ngrok tunnel answers header-less browser GETs with an HTML warning page, which made the
 * poll fail silently and the customer never saw "paid". The tunnel is only needed for SePay's inbound webhook.
 */
export const publicPaymentApi = <T>(path: string, init: ApiOptions = {}) => requestApi<T>(API_URL, path, init, false);

/** Upload một file qua multipart/form-data (field `file`). */
export function uploadFile<T>(path: string, file: File, fallbackError?: string) {
  const body = new FormData();
  body.append("file", file);
  return api<T>(path, { method: "POST", body, fallbackError });
}

/** Đường dẫn luồng sự kiện realtime (SSE); EventSource không gửi được header nên token đi qua query. */
export function realtimeUrl(token: string) {
  return `${API_URL}/realtime/stream?token=${encodeURIComponent(token)}`;
}

/** Tải file (CSV báo cáo…) có xác thực rồi lưu về máy. */
export async function downloadFile(path: string, fallbackName: string, post?: unknown) {
  const scope = sessionScope();
  const token = getToken(scope);
  const headers: Record<string, string> = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  if (post !== undefined) headers["Content-Type"] = "application/json";
  const response = await fetch(`${API_URL}${path}`, {
    method: post === undefined ? "GET" : "POST",
    headers,
    body: post === undefined ? undefined : JSON.stringify(post),
    cache: "no-store",
  });
  if (!response.ok) {
    expireSessionOn401(response, token, scope);
    const body = await response.json().catch(() => null);
    throw new ApiError(body?.message ?? "Không tải được file.", response.status);
  }
  const disposition = response.headers.get("Content-Disposition") ?? "";
  const name = disposition.match(/filename="?([^";]+)"?/)?.[1] ?? fallbackName;
  const url = URL.createObjectURL(await response.blob());
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  link.click();
  URL.revokeObjectURL(url);
}

/** Thông báo lỗi tiếng Việt từ một lỗi bất kỳ. */
export const errorText = (cause: unknown, fallback = "Đã có lỗi xảy ra") =>
  cause instanceof Error && cause.message ? cause.message : fallback;

/** Tải một ảnh do người dùng gửi (đánh giá, đổi trả, chat) lên Cloudinary, trả URL. */
export const uploadImage = (file: File) =>
  uploadFile<{ url: string; publicId: string }>("/media/images", file, "Không tải được ảnh.").then(
    (result) => result.url,
  );
