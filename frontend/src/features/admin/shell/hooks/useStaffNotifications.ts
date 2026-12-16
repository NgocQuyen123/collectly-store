"use client";

import { getNotifications, markAllNotificationsRead, markNotificationRead } from "@/features/notifications/api";
import type { AppNotification } from "@/features/notifications/types";
import { useRealtime } from "@/lib/realtime";
import { useApiQuery } from "@/lib/use-api-query";
import { useSession } from "@/lib/use-session";

/** Thông báo chung của admin/nhân viên, cập nhật realtime. */
export function useStaffNotifications() {
  const user = useSession();
  const list = useApiQuery(user ? `staff-notifications:${user.id}` : null, () => getNotifications("admin"));
  useRealtime("notification", list.reload);
  const data = list.data;
  const stamp = () => new Date().toISOString();

  return {
    data,
    async open(item: AppNotification) {
      if (item.readAt || !data) return;
      list.setData({
        ...data,
        unread: Math.max(0, data.unread - 1),
        data: data.data.map((entry) => (entry._id === item._id ? { ...entry, readAt: stamp() } : entry)),
      });
      await markNotificationRead("admin", item._id).catch(() => list.reload());
    },
    async readAll() {
      if (!data) return;
      list.setData({
        ...data,
        unread: 0,
        data: data.data.map((entry) => ({ ...entry, readAt: entry.readAt ?? stamp() })),
      });
      await markAllNotificationsRead("admin").catch(() => list.reload());
    },
  };
}
