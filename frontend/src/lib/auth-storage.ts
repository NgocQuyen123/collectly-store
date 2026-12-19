/**
 * Nơi DUY NHẤT đọc/ghi phiên đăng nhập trong trình duyệt.
 * Không gọi trực tiếp localStorage với các key bên dưới ở nơi khác.
 */

const TOKEN_KEY = "collectly-token";
const USER_KEY = "collectly-user";
type SessionScope = "customer" | "admin";
type StoredSession = { token: string; user: SessionUser };

export function sessionScope(path = typeof window === "undefined" ? "/" : window.location.pathname): SessionScope {
  return path === "/admin" || path.startsWith("/admin/") ? "admin" : "customer";
}

const sessionKey = (scope: SessionScope) => `collectly-session-${scope}`;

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

// Phiên từ phiên bản trước vẫn dùng được trong khu vực tương ứng với vai trò.
function legacySession(scope: SessionScope): StoredSession | null {
  const raw = localStorage.getItem(USER_KEY);
  const token = localStorage.getItem(TOKEN_KEY);
  if (!raw || !token) return null;
  const user = JSON.parse(raw) as SessionUser;
  return user && scope === (isStaffUser(user) ? "admin" : "customer") ? { token, user } : null;
}

function readSession(scope: SessionScope): StoredSession | null {
  if (!isBrowser()) return null;
  try {
    const raw = localStorage.getItem(sessionKey(scope));
    return raw ? JSON.parse(raw) as StoredSession : legacySession(scope);
  } catch {
    return null;
  }
}

export function getToken(scope = sessionScope()): string | null {
  return readSession(scope)?.token ?? null;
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
export function getStoredUser(scope = sessionScope()): SessionUser | null {
  return readSession(scope)?.user ?? null;
}

function removeLegacy(scope: SessionScope) {
  try {
    if (!legacySession(scope)) return;
  } catch {
    return;
  }
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
}

export function saveSession(accessToken: string, user: SessionUser) {
  const scope = isStaffUser(user) ? "admin" : "customer";
  localStorage.setItem(sessionKey(scope), JSON.stringify({ token: accessToken, user }));
  removeLegacy(scope);
  window.dispatchEvent(new Event(AUTH_CHANGE_EVENT));
}

export function clearSession(scope = sessionScope()) {
  removeLegacy(scope);
  localStorage.removeItem(sessionKey(scope));
  window.dispatchEvent(new Event(AUTH_CHANGE_EVENT));
}

/** Cập nhật một phần thông tin người dùng đã lưu (đổi tên, ảnh đại diện). */
export function updateStoredUser(patch: Partial<SessionUser>) {
  const current = readSession(sessionScope());
  if (!current) return;
  saveSession(current.token, { ...current.user, ...patch });
}

export const isStaffUser = (user: SessionUser | null) => user?.role === "admin" || user?.role === "staff";
