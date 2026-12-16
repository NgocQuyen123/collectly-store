import Link from "next/link";
import { timeAgo } from "@/lib/format";
import { NOTIFICATION_ICONS, type AppNotification } from "./types";

type Props = { items: AppNotification[]; onOpen: (notification: AppNotification) => void };

/** Danh sách thông báo dùng chung cho popover và trang thông báo. */
export function NotificationList({ items, onOpen }: Props) {
  return (
    <div>
      {items.map((item) => {
        const content = (
          <>
            <span className="notif-icon" aria-hidden="true">
              {NOTIFICATION_ICONS[item.type] ?? "ℹ"}
            </span>
            <span style={{ flex: 1, minWidth: 0 }}>
              <strong>{item.title}</strong>
              {item.body && <span className="small muted" style={{ display: "block" }}>{item.body}</span>}
              <time dateTime={item.createdAt}>{timeAgo(item.createdAt)}</time>
            </span>
          </>
        );
        const className = `notif-item${item.readAt ? "" : " unread"}`;
        return item.link ? (
          <Link key={item._id} className={className} href={item.link} onClick={() => onOpen(item)}>
            {content}
          </Link>
        ) : (
          <button key={item._id} type="button" className={className} onClick={() => onOpen(item)}>
            {content}
          </button>
        );
      })}
    </div>
  );
}
