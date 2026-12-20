"use client";

import { usePathname } from "next/navigation";
import { useRealtime } from "@/lib/realtime";
import { useApiQuery } from "@/lib/use-api-query";
import type { AdminBadgeKey } from "../admin-navigation";
import { getNavBadges } from "../api";

const NO_BADGES: Record<AdminBadgeKey, number> = {
  orders: 0,
  returns: 0,
  inventory: 0,
  chat: 0,
  reviews: 0,
  transactions: 0,
  refunds: 0,
  cod: 0,
};

/** Huy hiệu số ở menu: tải lại khi đổi trang và khi có thông báo/chat realtime. */
export function useNavBadges(): Record<AdminBadgeKey, number> {
  const pathname = usePathname();
  const badges = useApiQuery(`nav-badges:${pathname}`, getNavBadges);
  useRealtime("notification", badges.reload);
  useRealtime("chat", badges.reload);
  return { ...NO_BADGES, ...badges.data };
}
