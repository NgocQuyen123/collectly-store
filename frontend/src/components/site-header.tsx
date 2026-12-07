"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const navigationItems = [
  { label: "Cửa Hàng", href: "/" },
  { label: "Mac", href: "/products" },
  { label: "iPad", href: "/products" },
  { label: "iPhone", href: "/products" },
  { label: "Watch", href: "/products" },
  { label: "AirPods", href: "/products" },
];

export function SiteHeader() {
  const pathname = usePathname();
  if (pathname === "/forgot-password" || pathname.startsWith("/admin")) return null;
  return (
    <header className="sticky top-0 z-50 h-[60px] border-b border-white/10 bg-black text-white/80">
      <div className="mx-auto flex h-full max-w-[994px] items-center justify-between gap-8 px-5 sm:px-9 lg:px-12">
        <Link
          className="grid h-11 w-[14px] shrink-0 place-items-center text-white/80"
          href="/"
          aria-label="Collectly Store"
        >
          <svg
            height="44"
            viewBox="0 0 14 44"
            width="14"
            xmlns="http://www.w3.org/2000/svg"
            className="fill-current"
            aria-hidden="true"
          >
            <path d="m13.0729 17.6825a3.61 3.61 0 0 0 -1.7248 3.0365 3.5132 3.5132 0 0 0 2.1379 3.2223 8.394 8.394 0 0 1 -1.0948 2.2618c-.6816.9812-1.3943 1.9623-2.4787 1.9623s-1.3633-.63-2.613-.63c-1.2187 0-1.6525.6507-2.644.6507s-1.6834-.9089-2.4787-2.0243a9.7842 9.7842 0 0 1 -1.6628-5.2776c0-3.0984 2.014-4.7405 3.9969-4.7405 1.0535 0 1.9314.6919 2.5924.6919.63 0 1.6112-.7333 2.8092-.7333a3.7579 3.7579 0 0 1 3.1604 1.5802zm-3.7284-2.8918a3.5615 3.5615 0 0 0 .8469-2.22 1.5353 1.5353 0 0 0 -.031-.32 3.5686 3.5686 0 0 0 -2.3445 1.2084 3.4629 3.4629 0 0 0 -.8779 2.1585 1.419 1.419 0 0 0 .031.2892 1.19 1.19 0 0 0 .2169.0207 3.0935 3.0935 0 0 0 2.1586-1.1368z" />
          </svg>
        </Link>
        <nav
          className="flex min-w-0 flex-1 items-center justify-center gap-12 overflow-x-auto whitespace-nowrap text-[12px]"
          aria-label="Điều hướng chính"
        >
          {navigationItems.map(({ label, href }) => (
            <Link className="transition-colors hover:text-white" href={href} key={label}>
              {label}
            </Link>
          ))}
        </nav>
        <div className="flex shrink-0 items-center gap-8 text-white/80">
          <Link
            className="transition-colors hover:text-white"
            href="/products"
            aria-label="Tìm kiếm sản phẩm"
            title="Tìm kiếm sản phẩm"
          >
            <svg
              aria-hidden="true"
              className="size-[19px]"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.7"
            >
              <circle cx="10.8" cy="10.8" r="6.8" />
              <path d="m16 16 5 5" />
            </svg>
          </Link>
          <span className="text-white/80" role="img" aria-label="Giỏ hàng" title="Giỏ hàng">
            <svg
              aria-hidden="true"
              className="size-[19px]"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.7"
            >
              <rect x="4.5" y="7.5" width="15" height="14" rx="2" />
              <path d="M8 8V6a4 4 0 0 1 8 0v2" />
            </svg>
          </span>
        </div>
      </div>
    </header>
  );
}
