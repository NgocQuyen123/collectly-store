export type NotificationType = "order" | "payment" | "shipping" | "promotion" | "return" | "refund" | "chat" | "system";

export type AppNotification = {
  _id: string;
  type: NotificationType;
  title: string;
  body: string;
  link?: string;
  image?: string;
  readAt?: string;
  createdAt: string;
};

export type NotificationPage = { data: AppNotification[]; total: number; unread: number };

/** `me`: thông báo của khách; `admin`: thông báo chung cho admin/nhân viên. */
export type NotificationScope = "me" | "admin";

export const NOTIFICATION_ICONS: Record<NotificationType, string> = {
  order: "📦",
  payment: "💳",
  shipping: "🚚",
  promotion: "🎁",
  return: "↩",
  refund: "💸",
  chat: "💬",
  system: "ℹ",
};
