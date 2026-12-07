/**
 * Nơi DUY NHẤT đọc/ghi phiên đăng nhập trong trình duyệt.
 * Không gọi trực tiếp localStorage với các key bên dưới ở nơi khác.
 */

const TOKEN_KEY = "collectly-token";
const USER_KEY = "collectly-user";

/** Sự kiện phát ra mỗi khi đăng nhập/đăng xuất, để header và các màn khác cập nhật. */
export const AUTH_CHANGE_EVENT = "collectly-auth-change";

export type SessionUser = {
  id: string;
  name: string;
  email?: string;
  role: "customer" | "admin";
};

const isBrowser = () => typeof window !== "undefined";

export function getToken(): string | null {
  return isBrowser() ? localStorage.getItem(TOKEN_KEY) : null;
}

/** Thông tin người dùng đã lưu; trả `null` nếu chưa đăng nhập hoặc dữ liệu hỏng. */
export function getStoredUser(): SessionUser | null {
  if (!isBrowser()) return null;
  const raw = localStorage.getItem(USER_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as SessionUser;
  } catch {
    return null;
  }
}

export function saveSession(accessToken: string, user: SessionUser) {
  localStorage.setItem(TOKEN_KEY, accessToken);
  localStorage.setItem(USER_KEY, JSON.stringify(user));
  window.dispatchEvent(new Event(AUTH_CHANGE_EVENT));
}

export function clearSession() {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
  window.dispatchEvent(new Event(AUTH_CHANGE_EVENT));
}
