"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { BellIcon } from "@/components/ui/icons";
import { useNotifications } from "./hooks/useNotifications";
import { NotificationList } from "./notification-list";

/** Chuông thông báo trên thanh điều hướng trang khách. */
export function NotificationBell() {
  const { loggedIn, data, open, readAll } = useNotifications("me");
  const [visible, setVisible] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!visible) return;
    const onClick = (event: MouseEvent) => {
      if (!wrapRef.current?.contains(event.target as Node)) setVisible(false);
    };
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, [visible]);

  if (!loggedIn) return null;
  const unread = data?.unread ?? 0;
  return (
    <div className="popover-wrap" ref={wrapRef}>
      <button
        type="button"
        className="nav-icon"
        aria-label={unread ? `Thông báo, ${unread} chưa đọc` : "Thông báo"}
        aria-expanded={visible}
        onClick={() => setVisible((value) => !value)}
      >
        <BellIcon />
        {unread > 0 && <span className="nav-badge">{unread > 99 ? "99+" : unread}</span>}
      </button>
      {visible && (
        <div className="popover">
          <div className="row-between">
            <p className="popover-title">Thông báo</p>
            {unread > 0 && (
              <button type="button" className="text-link small" onClick={() => void readAll()}>
                Đánh dấu đã đọc
              </button>
            )}
          </div>
          {data?.data.length ? (
            <div onClick={() => setVisible(false)}>
              <NotificationList items={data.data.slice(0, 8)} onOpen={(item) => void open(item)} />
            </div>
          ) : (
            <p className="muted small" style={{ padding: 12 }}>
              Chưa có thông báo nào.
            </p>
          )}
          <Link className="menu-link" href="/tai-khoan/thong-bao" onClick={() => setVisible(false)}>
            Xem tất cả thông báo
          </Link>
        </div>
      )}
    </div>
  );
}
