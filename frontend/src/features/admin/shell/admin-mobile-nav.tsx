import Link from "next/link";
import { Fragment } from "react";
import { NavBadge } from "./admin-badge-count";
import { groupBadge, type AdminBadgeKey, type AdminNavEntry, type AdminNavGroup } from "./admin-navigation";

type AdminMobileNavProps = {
  entries: AdminNavEntry[];
  active: string | undefined;
  badges: Record<AdminBadgeKey, number>;
  isOpen: (group: AdminNavGroup) => boolean;
  onToggle: (group: AdminNavGroup) => void;
};

/** Thanh điều hướng cuộn ngang cho màn hình nhỏ (dưới md). */
export function AdminMobileNav({ entries, active, badges, isOpen, onToggle }: AdminMobileNavProps) {
  return (
    <nav
      aria-label="Điều hướng quản trị"
      className="flex gap-1 overflow-x-auto border-b border-[#c3c4c7] bg-white px-4 py-2 text-[13px] md:hidden"
    >
      {entries.map((entry) => {
        if (entry.kind === "link") {
          return (
            <Link
              key={entry.href}
              className={`cursor-pointer whitespace-nowrap px-3 py-2 ${
                active === entry.href ? "border-b-2 border-[#2271b1] font-semibold text-[#1d2327]" : "text-[#50575e]"
              }`}
              href={entry.href}
            >
              {entry.label}
            </Link>
          );
        }

        const open = isOpen(entry);
        return (
          <Fragment key={entry.key}>
            <button
              aria-expanded={open}
              className="flex cursor-pointer items-center gap-1 whitespace-nowrap px-3 py-2 text-[#50575e]"
              onClick={() => onToggle(entry)}
              type="button"
            >
              {entry.label} {open ? "▴" : "▾"}
              {!open && <NavBadge count={groupBadge(entry, badges)} />}
            </button>
            {open &&
              entry.items.map((item) => (
                <Link
                  key={item.href}
                  className={`flex cursor-pointer items-center gap-1 whitespace-nowrap px-3 py-2 ${
                    active === item.href ? "font-semibold text-[#3858e9]" : "text-[#50575e]"
                  }`}
                  href={item.href}
                >
                  {item.label}
                  {item.badge && <NavBadge count={badges[item.badge]} />}
                </Link>
              ))}
          </Fragment>
        );
      })}
    </nav>
  );
}
