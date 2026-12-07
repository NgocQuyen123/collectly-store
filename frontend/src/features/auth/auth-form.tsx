import { LoginForm } from "./components/login-form";
import { RegisterForm } from "./components/register-form";

/** Điểm vào cho các trang /login, /register, /admin/login. */
export function AuthForm({ mode, adminLogin = false }: { mode: "login" | "register"; adminLogin?: boolean }) {
  return mode === "register" ? <RegisterForm /> : <LoginForm adminLogin={adminLogin} />;
}
