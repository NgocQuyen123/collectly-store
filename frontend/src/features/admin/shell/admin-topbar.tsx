import Link from "next/link";

/** Thanh đen trên cùng: logo, lời chào, đăng xuất. */
export function AdminTopbar({ adminName, onLogout }: { adminName: string; onLogout: () => void }) {
  return (
    <header className="flex h-8 items-center justify-between bg-[#1d1d1d] px-4 text-[13px] text-white">
      <Link className="cursor-pointer font-semibold text-white hover:text-[#72aee6]" href="/admin/dashboard">
        Collectly Store <span className="font-normal text-[#a7aaad]">— Quản trị</span>
      </Link>
      <div className="flex items-center gap-4">
        <span className="hidden text-[#c3c4c7] sm:inline">Xin chào, {adminName}</span>
        <button className="cursor-pointer text-[#f0f0f1] hover:text-[#72aee6]" onClick={onLogout} type="button">
          Đăng xuất
        </button>
      </div>
    </header>
  );
}
