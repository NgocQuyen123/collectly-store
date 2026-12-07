import type { ReactNode } from "react";
import type { AdminIconName } from "./admin-navigation";

const paths: Record<AdminIconName, ReactNode> = {
  dashboard: (
    <>
      <path d="M3 13a9 9 0 1 1 18 0" />
      <path d="M12 13 17 8" />
      <path d="M5 18h14" />
      <circle cx="12" cy="13" r="1" fill="currentColor" />
    </>
  ),
  products: (
    <>
      <path d="m12 3 9 5-9 5-9-5 9-5Z" />
      <path d="M3 8v9l9 5 9-5V8" />
      <path d="M12 13v9" />
      <path d="m7.5 5.5 9 5" />
    </>
  ),
  accounts: (
    <>
      <circle cx="9" cy="8" r="3.5" />
      <path d="M2.5 20v-1a6.5 6.5 0 0 1 13 0v1" />
      <path d="M16 5.2a3.5 3.5 0 0 1 0 6.6M18 14a5.5 5.5 0 0 1 3.5 5.1v.9" />
    </>
  ),
  orders: (
    <>
      <path d="M6 3h12a2 2 0 0 1 2 2v16l-4-2-4 2-4-2-4 2V5a2 2 0 0 1 2-2Z" />
      <path d="M8 8h8M8 12h8M8 16h4" />
    </>
  ),
};

/** Biểu tượng nét mảnh cho từng mục menu admin. */
export function AdminMenuIcon({ name }: { name: AdminIconName }) {
  return (
    <svg
      aria-hidden="true"
      className="size-[18px] shrink-0"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {paths[name]}
    </svg>
  );
}

export function ChevronIcon({ open }: { open: boolean }) {
  return (
    <svg
      aria-hidden="true"
      className={`size-3 transition-transform ${open ? "rotate-180" : ""}`}
      viewBox="0 0 12 12"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
    >
      <path d="m2 4 4 4 4-4" />
    </svg>
  );
}
