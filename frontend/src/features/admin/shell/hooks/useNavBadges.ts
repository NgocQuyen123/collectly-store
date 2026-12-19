"use client";

import { usePathname } from "next/navigation";
import { useRealtime } from "@/lib/realtime";
import { useApiQuery } from "@/lib/use-api-query";
import { getActionableOrderCount, getUnreadChatCount } from "../api";
import type { AdminBadgeKey } from "../admin-navigation";
import type { RequiredPermission } from "../admin-permissions";

/** Huy hiệu số ở menu: tải lại khi đổi trang và khi có thông báo/chat realtime. Chỉ gọi API nếu có quyền. */
export function useNavBadges(can: (permission: RequiredPermission) => boolean): Record<AdminBadgeKey, number> {
  const pathname = usePathname();
  const orders = useApiQuery(can("orders") ? `nav-orders:${pathname}` : null, getActionableOrderCount);
  const chat = useApiQuery(can("chat") ? `nav-chat:${pathname}` : null, getUnreadChatCount);
  useRealtime("notification", orders.reload);
  useRealtime("chat", chat.reload);
  return { orders: orders.data?.count ?? 0, chat: chat.data?.count ?? 0 };
}
