"use client";

import Link from "next/link";
import { useState } from "react";
import { useStaffNotifications } from "./hooks/useStaffNotifications";
import { timeAgo } from "@/lib/format";

/** Chuông thông báo cho admin/nhân viên trên thanh đen (đơn mới, giao dịch lệch, đổi trả…). */
export function AdminNotificationBell() {
  const { data, open, readAll } = useStaffNotifications();
  const [visible, setVisible] = useState(false);
  const unread = data?.unread ?? 0;
  return (
    <div className="relative">
      <button
        type="button"
        className="relative cursor-pointer px-1 text-[#f0f0f1] hover:text-[#72aee6]"
        aria-label={`Thông báo${unread ? `, ${unread} chưa đọc` : ""}`}
        onClick={() => setVisible((value) => !value)}
      >
        🔔
        {unread > 0 && (
          <span className="absolute -right-2 -top-1 rounded-full bg-[#d63638] px-1.5 text-[10px] leading-4 text-white">
            {unread > 99 ? "99+" : unread}
          </span>
        )}
      </button>
      {visible && (
        <div className="absolute right-0 top-7 z-50 w-80 border border-[#c3c4c7] bg-white text-[13px] text-[#1d2327] shadow-lg">
          <div className="flex items-center justify-between border-b border-[#dcdcde] px-3 py-2 font-semibold">
            Thông báo
            {unread > 0 && (
              <button type="button" className="text-[12px] font-normal text-[#2271b1]" onClick={() => void readAll()}>
                Đánh dấu đã đọc
              </button>
            )}
          </div>
          <div className="max-h-96 overflow-y-auto">
            {!data?.data.length && <p className="px-3 py-6 text-center text-[#646970]">Chưa có thông báo.</p>}
            {data?.data.map((item) => (
              <Link
                key={item._id}
                href={item.link ?? "/admin/dashboard"}
                onClick={() => {
                  void open(item);
                  setVisible(false);
                }}
                className={`block border-b border-[#f0f0f1] px-3 py-2 hover:bg-[#f6f7f7] ${item.readAt ? "" : "bg-[#f0f6fc]"}`}
              >
                <div className="font-medium">{item.title}</div>
                {item.body && <div className="text-[12px] text-[#50575e]">{item.body}</div>}
                <div className="text-[11px] text-[#8c8f94]">{timeAgo(item.createdAt)}</div>
              </Link>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
