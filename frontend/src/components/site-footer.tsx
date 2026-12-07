"use client";

import { usePathname } from "next/navigation";

const footerColumns = [
  {
    groups: [
      {
        title: "Mua Sắm Và Tìm Hiểu",
        items: ["Cửa Hàng", "Mac", "iPad", "iPhone", "Watch", "AirPods", "Nhà", "AirTag", "Phụ Kiện", "Thẻ Quà Tặng"],
      },
      { title: "Ví Apple", items: ["Ví", "Apple Pay"] },
    ],
  },
  {
    groups: [
      { title: "Tài Khoản", items: ["Quản Lý Tài Khoản Apple Của Bạn", "Tài Khoản Apple Store", "iCloud.com"] },
      {
        title: "Giải Trí",
        items: ["Apple TV", "Apple Music", "Apple Arcade", "Apple Fitness+", "Apple Podcasts", "Apple Books"],
      },
    ],
  },
  {
    groups: [
      {
        title: "Apple Store",
        items: ["Ứng Dụng Apple Store", "Apple Trade In", "Tài Chính", "Tình Trạng Đơn Hàng", "Hỗ Trợ Mua Hàng"],
      },
    ],
  },
  {
    groups: [
      { title: "Dành Cho Doanh Nghiệp", items: ["Apple Và Doanh Nghiệp", "Mua Hàng Cho Doanh Nghiệp"] },
      { title: "Cho Giáo Dục", items: ["Apple Và Giáo Dục", "Mua Hàng Cho Bậc Đại Học"] },
      { title: "Cho Chăm Sóc Sức Khỏe", items: ["Apple Và Chăm Sóc Sức Khỏe"] },
      { title: "Cho Chính Phủ", items: ["Apple Và Chính Phủ"] },
    ],
  },
  {
    groups: [
      {
        title: "Giá Trị Cốt Lõi Của Apple",
        items: ["Trợ Năng", "Môi Trường", "Quyền Riêng Tư", "Đổi Mới Chuỗi Cung Ứng"],
      },
      {
        title: "Về Apple",
        items: ["Newsroom", "Lãnh Đạo Của Apple", "Nhà Đầu Tư", "Đạo Đức & Quy Tắc", "Sự Kiện", "Liên Hệ Apple"],
      },
    ],
  },
];

export function SiteFooter() {
  const pathname = usePathname();
  if (pathname.startsWith("/admin")) return null;

  return (
    <footer className="w-full bg-[#f5f5f7] text-[#6e6e73]">
      <div className="mx-auto max-w-[994px] px-6 py-8 sm:px-10 lg:px-12">
        <div className="space-y-3 border-b border-[#d2d2d7] pb-7 text-[12px] leading-[1.55]">
          <p>Apple TV yêu cầu đăng ký thuê bao.</p>
          <p>
            Một số tính năng có thể thay đổi. Một số tính năng, ứng dụng và dịch vụ chỉ khả dụng ở một số khu vực hoặc
            ngôn ngữ.
          </p>
        </div>
        <div className="grid grid-cols-2 gap-x-8 gap-y-8 pt-7 sm:grid-cols-3 lg:grid-cols-5 lg:gap-x-10">
          {footerColumns.map((column, columnIndex) => (
            <div className="space-y-7" key={columnIndex}>
              {column.groups.map((group) => (
                <section className="space-y-3" key={group.title}>
                  <h2 className="text-[12px] font-semibold leading-5 text-[#1d1d1f]">{group.title}</h2>
                  <ul className="space-y-2 text-[12px] leading-[1.45]">
                    {group.items.map((item) => (
                      <li key={item}>
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </section>
              ))}
            </div>
          ))}
        </div>
      </div>
    </footer>
  );
}
