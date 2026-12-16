import type { Metadata } from "next";
import { Inter } from "next/font/google";
import { Suspense } from "react";
import "./globals.css";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { CartButton } from "@/features/cart/cart-button";
import { CategoryNavLinks } from "@/features/categories/category-nav-links";
import { ChatWidget } from "@/features/chat/chat-widget";
import { NotificationBell } from "@/features/notifications/notification-bell";
import { ProductSearch } from "@/features/products/components/product-search";
import { AccountMenu } from "@/features/users/account-menu";

/**
 * Font giao diện khách gần với SF Pro của Apple. Máy Apple vẫn dùng SF Pro của hệ thống
 * (xem `--font-ui` trong globals.css); Windows/Android dùng Inter thay cho Arial.
 */
const inter = Inter({ subsets: ["latin", "vietnamese"], variable: "--font-inter", display: "swap" });

export const metadata: Metadata = {
  title: "Collectly Store — Công nghệ được tuyển chọn",
  description: "Khám phá những món đồ công nghệ được tuyển chọn kỹ càng cho cuộc sống mỗi ngày.",
};

// Header nhận các phần do feature cung cấp qua slot, để components/ không phải import features/.
export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="vi" className={`${inter.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col">
        <Suspense fallback={null}>
          <SiteHeader
            links={<CategoryNavLinks />}
            actions={
              <>
                <ProductSearch />
                <NotificationBell />
                <CartButton />
                <AccountMenu />
              </>
            }
          />
        </Suspense>
        {children}
        <Suspense fallback={null}>
          <SiteFooter />
          <ChatWidget />
        </Suspense>
      </body>
    </html>
  );
}
