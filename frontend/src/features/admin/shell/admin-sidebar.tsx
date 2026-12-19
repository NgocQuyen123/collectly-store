import Link from "next/link";
import { AdminMenuIcon, ChevronIcon } from "./admin-menu-icon";
import { NavBadge } from "./admin-badge-count";
import { groupBadge, isInGroup, type AdminBadgeKey, type AdminNavEntry, type AdminNavGroup } from "./admin-navigation";

type AdminSidebarProps = {
  entries: AdminNavEntry[];
  pathname: string;
  /** href của mục đang chọn (xem `activeHref`). */
  active: string | undefined;
  badges: Record<AdminBadgeKey, number>;
  isOpen: (group: AdminNavGroup) => boolean;
  onToggle: (group: AdminNavGroup) => void;
};

/** Sidebar desktop (ẩn dưới md). */
export function AdminSidebar({ entries, pathname, active, badges, isOpen, onToggle }: AdminSidebarProps) {
  return (
    <aside className="hidden w-52 shrink-0 bg-[#1d1d1d] pt-3 text-[13px] text-white md:block">
      <nav aria-label="Điều hướng quản trị" className="sticky top-0 max-h-screen space-y-0.5 overflow-y-auto pb-3">
        {entries.map((entry) =>
          entry.kind === "link" ? (
            <Link
              key={entry.href}
              className={`relative flex cursor-pointer items-center gap-3 px-4 py-2.5 text-white transition-colors ${
                active === entry.href ? "bg-[#3858e9] font-medium" : "hover:bg-[#2c2c2c]"
              }`}
              href={entry.href}
            >
              <AdminMenuIcon name={entry.icon} />
              {entry.label}
            </Link>
          ) : (
            <SidebarGroup
              key={entry.key}
              group={entry}
              pathname={pathname}
              active={active}
              badges={badges}
              open={isOpen(entry)}
              onToggle={() => onToggle(entry)}
            />
          ),
        )}
      </nav>
    </aside>
  );
}

function SidebarGroup({
  group,
  pathname,
  active,
  badges,
  open,
  onToggle,
}: {
  group: AdminNavGroup;
  pathname: string;
  active: string | undefined;
  badges: Record<AdminBadgeKey, number>;
  open: boolean;
  onToggle: () => void;
}) {
  return (
    <div>
      <button
        aria-expanded={open}
        className={`flex w-full cursor-pointer items-center gap-3 px-4 py-2.5 text-left text-white transition-colors ${
          isInGroup(group, pathname) ? "bg-[#2c2c2c]" : "hover:bg-[#2c2c2c]"
        }`}
        onClick={onToggle}
        type="button"
      >
        <AdminMenuIcon name={group.icon} />
        <span className="flex-1">{group.label}</span>
        {!open && <NavBadge count={groupBadge(group, badges)} />}
        <ChevronIcon open={open} />
      </button>
      {open && (
        <ul className="bg-[#2c2c2c] py-1">
          {group.items.map((item) => {
            const current = active === item.href;
            return (
              <li key={item.href}>
                <Link
                  aria-current={current ? "page" : undefined}
                  className={`flex cursor-pointer items-center py-2 pl-12 pr-3 text-[12px] text-white hover:bg-[#383838] ${
                    current ? "font-semibold text-[#72aee6]" : ""
                  }`}
                  href={item.href}
                >
                  {item.label}
                  {item.badge && <NavBadge count={badges[item.badge]} />}
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
