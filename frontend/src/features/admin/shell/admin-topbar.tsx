import Link from "next/link";
import { AdminNotificationBell } from "./admin-notification-bell";

/** Thanh đen trên cùng kiểu WordPress: tên site, xem cửa hàng, thông báo, lời chào, đăng xuất. */
export function AdminTopbar({
  userName,
  roleLabel,
  onLogout,
}: {
  userName: string;
  roleLabel: string;
  onLogout: () => void;
}) {
  return (
    <header className="flex h-8 items-center justify-between bg-[#1d1d1d] px-4 text-[13px] text-white">
      <div className="flex items-center gap-4">
        <Link className="cursor-pointer font-semibold text-white hover:text-[#72aee6]" href="/admin/dashboard">
          Collectly Store <span className="font-normal text-[#a7aaad]">— Quản trị</span>
        </Link>
        <Link className="hidden text-[#c3c4c7] hover:text-[#72aee6] sm:inline" href="/" target="_blank">
          Xem cửa hàng ↗
        </Link>
      </div>
      <div className="flex items-center gap-4">
        <AdminNotificationBell />
        <span className="hidden text-[#c3c4c7] sm:inline">
          Xin chào, {userName} <span className="text-[#8c8f94]">({roleLabel})</span>
        </span>
        <button className="cursor-pointer text-[#f0f0f1] hover:text-[#72aee6]" onClick={onLogout} type="button">
          Đăng xuất
        </button>
      </div>
    </header>
  );
}
