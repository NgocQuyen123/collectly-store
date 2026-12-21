"use client";

import { EmptyState } from "@/components/empty-state";
import { ErrorMessage, LoadingMessage } from "@/components/feedback";
import { Pager } from "@/components/ui/pager";
import { useNotifications } from "./hooks/useNotifications";
import { NotificationList } from "./notification-list";

const PAGE_SIZE = 20;

/** Trang thông báo của khách (UC20). */
export function NotificationsPage() {
  const { data, error, page, setPage, open, readAll } = useNotifications("me");
  return (
    <div className="stack">
      <div className="row-between">
        <h1>Thông báo</h1>
        {!!data?.unread && (
          <button type="button" className="button button-secondary button-small" onClick={() => void readAll()}>
            Đánh dấu tất cả đã đọc
          </button>
        )}
      </div>
      {error && <ErrorMessage>{error}</ErrorMessage>}
      {!data && !error && <LoadingMessage />}
      {data?.data.length === 0 && (
        <EmptyState icon="🔔" title="Chưa có thông báo" description="Cập nhật đơn hàng và khuyến mãi sẽ hiển thị ở đây." />
      )}
      {data && data.data.length > 0 && <NotificationList items={data.data} onOpen={(item) => void open(item)} />}
      {data && <Pager page={page} total={data.total} limit={PAGE_SIZE} onChange={setPage} />}
    </div>
  );
}
