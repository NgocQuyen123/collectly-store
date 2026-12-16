/**
 * Nơi DUY NHẤT đọc/ghi phiên đăng nhập trong trình duyệt.
 * Không gọi trực tiếp localStorage với các key bên dưới ở nơi khác.
 */

const TOKEN_KEY = "collectly-token";
const USER_KEY = "collectly-user";

/** Sự kiện phát ra mỗi khi đăng nhập/đăng xuất, để header và các màn khác cập nhật. */
export const AUTH_CHANGE_EVENT = "collectly-auth-change";

export type UserRole = "customer" | "staff" | "admin";

export type SessionUser = {
  id: string;
  name: string;
  email?: string;
  role: UserRole;
  /** Quyền của nhân viên (staff); admin có toàn quyền. */
  permissions?: string[];
  avatar?: string;
};

const isBrowser = () => typeof window !== "undefined";

export function getToken(): string | null {
  return isBrowser() ? localStorage.getItem(TOKEN_KEY) : null;
}

/** Token còn hạn hay không (đọc `exp` trong payload JWT; không kiểm chữ ký — việc đó do backend làm). */
export function isTokenExpired(token: string): boolean {
  try {
    const payload = JSON.parse(atob(token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/"))) as { exp?: number };
    return typeof payload.exp !== "number" || payload.exp <= Date.now() / 1000;
  } catch {
    return true;
  }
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

/** Cập nhật một phần thông tin người dùng đã lưu (đổi tên, ảnh đại diện). */
export function updateStoredUser(patch: Partial<SessionUser>) {
  const current = getStoredUser();
  if (!current) return;
  localStorage.setItem(USER_KEY, JSON.stringify({ ...current, ...patch }));
  window.dispatchEvent(new Event(AUTH_CHANGE_EVENT));
}

export const isStaffUser = (user: SessionUser | null) => user?.role === "admin" || user?.role === "staff";
