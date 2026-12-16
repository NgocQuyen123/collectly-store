"use client";

import { EmptyState } from "@/components/empty-state";
import { ErrorMessage, LoadingMessage } from "@/components/feedback";
import { Pager } from "@/components/ui/pager";
import { OrderCard } from "./components/order-card";
import { useMyOrders } from "./hooks/useMyOrders";
import { CUSTOMER_ORDER_TABS } from "./order-labels";

/** Đơn hàng của tôi (UC17). */
export function MyOrdersPage() {
  const { status, setStatus, page, setPage, orders } = useMyOrders();
  const data = orders.data;
  return (
    <div className="stack">
      <h1>Đơn hàng của tôi</h1>
      <div className="tabs" role="tablist">
        {CUSTOMER_ORDER_TABS.map((tab) => {
          const count = tab.value ? data?.counts[tab.value] : undefined;
          return (
            <button
              key={tab.value || "all"}
              type="button"
              role="tab"
              aria-selected={status === tab.value}
              className={status === tab.value ? "active" : ""}
              onClick={() => setStatus(tab.value)}
            >
              {tab.label}
              {count ? ` (${count})` : ""}
            </button>
          );
        })}
      </div>
      {orders.error && <ErrorMessage>{orders.error}</ErrorMessage>}
      {!data && !orders.error && <LoadingMessage label="Đang tải đơn hàng…" />}
      {data?.data.length === 0 && (
        <EmptyState
          icon="📦"
          title="Chưa có đơn hàng"
          description="Các đơn bạn đặt sẽ hiển thị ở đây."
          action={{ label: "Mua sắm ngay", href: "/cua-hang" }}
        />
      )}
      {data?.data.map((order) => (
        <OrderCard key={order._id} order={order} />
      ))}
      {data && <Pager page={page} total={data.total} limit={data.limit} onChange={setPage} />}
    </div>
  );
}
