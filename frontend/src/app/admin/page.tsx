import { redirect } from "next/navigation";

/** Mở khu quản trị mặc định tại dashboard; trang con sẽ tự kiểm tra quyền admin. */
export default function AdminIndexPage() {
  redirect("/admin/dashboard");
}
