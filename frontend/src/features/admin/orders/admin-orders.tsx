"use client";

import { useState } from "react";
import type { AdminOrder } from "../api";
import { AdminAlert } from "../components/admin-alert";
import { AdminPageHeader } from "../components/admin-page-header";
import { Pagination } from "../components/pagination";
import { OrderDetailDrawer } from "./components/order-detail-drawer";
import { OrderFilters } from "./components/order-filters";
import { OrdersTable } from "./components/orders-table";
import { useAdminOrders } from "./hooks/useAdminOrders";
import { ORDERS_PAGE_SIZE } from "./order-labels";

/** Màn quản trị đơn hàng: chỉ ghép hook dữ liệu với các component hiển thị. */
export function AdminOrders() {
  const ordersState = useAdminOrders();
  const [selectedOrder, setSelectedOrder] = useState<AdminOrder | null>(null);

  return (
    <div className="mx-auto max-w-[1500px]">
      <AdminPageHeader
        title="Đơn hàng"
        description="Theo dõi đơn hàng và trạng thái thanh toán."
        actions={
          <button
            type="button"
            onClick={ordersState.reload}
            className="rounded border border-[#2271b1] bg-white px-3 py-1.5 text-[13px] text-[#2271b1] hover:bg-[#f0f6fc]"
          >
            Làm mới
          </button>
        }
      />

      {ordersState.error && <AdminAlert>{ordersState.error}</AdminAlert>}

      <OrderFilters
        paymentStatus={ordersState.paymentStatus}
        total={ordersState.total}
        searchInput={ordersState.searchInput}
        onPaymentStatusChange={ordersState.setPaymentStatus}
        onSearchInputChange={ordersState.setSearchInput}
        onSearchSubmit={ordersState.submitSearch}
      />

      <div className="overflow-hidden border border-[#c3c4c7] bg-white shadow-sm">
        <OrdersTable orders={ordersState.orders} loading={ordersState.loading} onSelect={setSelectedOrder} />
        <Pagination
          page={ordersState.page}
          pageSize={ORDERS_PAGE_SIZE}
          total={ordersState.total}
          unit="đơn hàng"
          disabled={ordersState.loading}
          onPageChange={ordersState.setPage}
        />
      </div>

      {selectedOrder && <OrderDetailDrawer order={selectedOrder} onClose={() => setSelectedOrder(null)} />}
    </div>
  );
}
