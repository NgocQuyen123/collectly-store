"use client";

import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { AdminAlert } from "../components/admin-alert";
import { AdminPageHeader } from "../components/admin-page-header";
import { adminSecondaryButtonClassName } from "../components/form-styles";
import { Pagination } from "../components/pagination";
import { StatusTabs } from "../components/status-tabs";
import { ORDERS_PAGE_SIZE } from "./api";
import { OrderDetailDrawer } from "./components/order-detail-drawer";
import { OrderFilters } from "./components/order-filters";
import { OrdersTable } from "./components/orders-table";
import { useAdminOrders } from "./hooks/useAdminOrders";
import { ORDER_TABS } from "./order-labels";

/** Màn quản trị đơn hàng (UC27, UC28). `?id=` mở sẵn chi tiết một đơn. */
export function AdminOrders() {
  const orders = useAdminOrders();
  const [openId, setOpenId] = useState<string | null>(useSearchParams().get("id"));
  const page = orders.data;
  const counts = page?.counts ?? {};
  const totalAll = Object.values(counts).reduce((sum, count) => sum + count, 0);

  return (
    <div className="w-full">
      <AdminPageHeader
        title="Đơn hàng"
        description="Xác nhận đơn, tạo vận đơn ViettelPost và theo dõi giao hàng."
        actions={
          <button type="button" onClick={orders.reload} className={adminSecondaryButtonClassName}>
            Làm mới
          </button>
        }
      />
      {orders.error && <AdminAlert>{orders.error}</AdminAlert>}
      {orders.action.notice && (
        <AdminAlert tone={orders.action.notice.tone} onDismiss={orders.action.clear}>
          {orders.action.notice.text}
        </AdminAlert>
      )}
      <StatusTabs
        tabs={ORDER_TABS.map((tab) => ({ ...tab, count: tab.value ? (counts[tab.value] ?? 0) : totalAll }))}
        value={orders.filters.status}
        onChange={(status) => orders.setFilter({ status })}
      />
      <OrderFilters filters={orders.filters} onChange={orders.setFilter} />
      {orders.selected.length > 0 && (
        <div className="mb-3 flex items-center gap-2 border border-[#c3c4c7] bg-white px-3 py-2 text-[13px]">
          Đã chọn {orders.selected.length} đơn:
          <button type="button" className={adminSecondaryButtonClassName} disabled={orders.action.busy} onClick={() => void orders.bulkWaybills()}>
            Tạo vận đơn hàng loạt
          </button>
          <button type="button" className={adminSecondaryButtonClassName} disabled={orders.action.busy} onClick={() => void orders.bulkPrint()}>
            In vận đơn
          </button>
          <button type="button" className="text-[#2271b1] hover:underline" onClick={orders.clearSelection}>
            Bỏ chọn
          </button>
        </div>
      )}
      <OrdersTable
        orders={page?.data ?? []}
        loading={orders.loading}
        selected={orders.selected}
        onToggle={orders.toggle}
        onToggleAll={orders.toggleAll}
        onOpen={setOpenId}
        footer={<Pagination page={orders.page} pageSize={ORDERS_PAGE_SIZE} total={page?.total ?? 0} unit="đơn hàng" disabled={orders.loading} onPageChange={orders.setPage} />}
      />
      {openId && <OrderDetailDrawer id={openId} onClose={() => setOpenId(null)} onChanged={orders.reload} />}
    </div>
  );
}
