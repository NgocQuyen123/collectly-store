import Link from "next/link";
import { AdminMenuIcon, ChevronIcon } from "./admin-menu-icon";
import { isInGroup, type AdminNavEntry, type AdminNavGroup } from "./admin-navigation";

type AdminSidebarProps = {
  entries: AdminNavEntry[];
  pathname: string;
  isOpen: (group: AdminNavGroup) => boolean;
  onToggle: (group: AdminNavGroup) => void;
};

/** Sidebar desktop (ẩn dưới md). */
export function AdminSidebar({ entries, pathname, isOpen, onToggle }: AdminSidebarProps) {
  return (
    <aside className="hidden w-40 shrink-0 bg-[#1d1d1d] pt-3 text-[13px] text-white md:block">
      <nav aria-label="Điều hướng quản trị" className="space-y-0.5">
        {entries.map((entry) =>
          entry.kind === "link" ? (
            <Link
              key={entry.href}
              className={`relative flex cursor-pointer items-center gap-3 px-4 py-2.5 text-white transition-colors ${
                pathname === entry.href ? "bg-[#3858e9] font-medium" : "hover:bg-[#2c2c2c]"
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
  open,
  onToggle,
}: {
  group: AdminNavGroup;
  pathname: string;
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
        <ChevronIcon open={open} />
      </button>
      {open && (
        <ul className="bg-[#2c2c2c] py-1">
          {group.items.map((item) => {
            const active = pathname === item.href;
            return (
              <li key={item.href}>
                <Link
                  aria-current={active ? "page" : undefined}
                  className={`block cursor-pointer py-2 pl-12 pr-3 text-[12px] text-white hover:bg-[#383838] ${
                    active ? "font-semibold text-[#72aee6]" : ""
                  }`}
                  href={item.href}
                >
                  {item.label}
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
