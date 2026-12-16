import { api } from "@/lib/api";
import type { NotificationPage, NotificationScope } from "./types";

const base = (scope: NotificationScope) => (scope === "admin" ? "/admin/notifications" : "/notifications/me");

export const getNotifications = (scope: NotificationScope, page = 1) =>
  api<NotificationPage>(`${base(scope)}?page=${page}`);

export const markNotificationRead = (scope: NotificationScope, id: string) =>
  api<unknown>(`${base(scope)}/${id}/read`, { method: "PATCH" });

export const markAllNotificationsRead = (scope: NotificationScope) =>
  api<unknown>(`${base(scope)}/read-all`, { method: "PATCH" });
