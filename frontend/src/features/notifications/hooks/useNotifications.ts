"use client";

import { useState } from "react";
import { useRealtime } from "@/lib/realtime";
import { useApiQuery } from "@/lib/use-api-query";
import { useSession } from "@/lib/use-session";
import { getNotifications, markAllNotificationsRead, markNotificationRead } from "../api";
import type { AppNotification, NotificationScope } from "../types";

/** Thông báo (UC20 / UC38): tải theo trang, cập nhật realtime, đánh dấu đã đọc. */
export function useNotifications(scope: NotificationScope = "me") {
  const user = useSession();
  const [page, setPage] = useState(1);
  const list = useApiQuery(user ? `notifications:${scope}:${user.id}:${page}` : null, () =>
    getNotifications(scope, page),
  );
  useRealtime("notification", list.reload);

  const data = list.data;
  const open = async (notification: AppNotification) => {
    if (notification.readAt || !data) return;
    list.setData({
      ...data,
      unread: Math.max(0, data.unread - 1),
      data: data.data.map((item) => (item._id === notification._id ? { ...item, readAt: new Date().toISOString() } : item)),
    });
    await markNotificationRead(scope, notification._id).catch(() => list.reload());
  };

  const readAll = async () => {
    if (!data) return;
    list.setData({ ...data, unread: 0, data: data.data.map((item) => ({ ...item, readAt: item.readAt ?? new Date().toISOString() })) });
    await markAllNotificationsRead(scope).catch(() => list.reload());
  };

  return { loggedIn: !!user, data, error: list.error, page, setPage, open, readAll };
}
