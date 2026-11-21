import type { Metadata } from "next";
import "./globals.css";
import Link from "next/link";
import { SiteHeader } from "@/components/site-header";

export const metadata: Metadata = {
  title: "Collectly Store — Công nghệ được tuyển chọn",
  description: "Khám phá những món đồ công nghệ được tuyển chọn kỹ càng cho cuộc sống mỗi ngày.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="vi" className="h-full antialiased">
      <body className="min-h-full flex flex-col"><SiteHeader />{children}<footer className="site-footer"><Link className="brand" href="/">collectly<span>.</span></Link><span>© 2026 Collectly Store</span><span>Chọn tốt, sống đẹp.</span></footer></body>
    </html>
  );
}
