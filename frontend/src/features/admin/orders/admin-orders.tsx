"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { AdminAlert } from "../components/admin-alert";
import { AdminPageHeader } from "../components/admin-page-header";
import {
  adminDangerButtonClassName,
  adminPrimaryButtonClassName,
  adminSecondaryButtonClassName,
} from "../components/form-styles";
import { PromptModal } from "../components/prompt-modal";
import { Pagination } from "../components/pagination";
import { StatusTabs } from "../components/status-tabs";
import { useAdminAccess } from "../shell/hooks/useAdminAccess";
import { adminOrderPath, ORDERS_PAGE_SIZE } from "./api";
import { OrderFilters } from "./components/order-filters";
import { OrdersTable } from "./components/orders-table";
import { WaybillModal } from "./components/waybill-modal";
import { useAdminOrders } from "./hooks/useAdminOrders";
import { ADMIN_CANCEL_REASONS, FORWARD_PATH, ORDER_STATUS_TEXT, ORDER_TABS } from "./order-labels";
import type { AdminOrderRow } from "./types";

type Order = AdminOrderRow;

/** Danh sách đơn hàng (UC27, UC28). `?id=` / `?open=` (link cũ trong thông báo) chuyển sang trang chi tiết. */
export function AdminOrders() {
  const orders = useAdminOrders();
  const { isAdmin } = useAdminAccess();
  const router = useRouter();
  /** Đang hỏi lý do huỷ: "bulk" = các đơn đã chọn, hoặc một đơn đổi từ ô trạng thái. */
  const [cancelling, setCancelling] = useState<"bulk" | Order | null>(null);
  const [waybillFor, setWaybillFor] = useState<Order | null>(null);
  const params = useSearchParams();
  const linkedId = params.get("id") ?? params.get("open");
  useEffect(() => {
    if (linkedId) router.replace(adminOrderPath(linkedId));
  }, [linkedId, router]);
  const page = orders.data;
  const counts = page?.counts ?? {};
  const totalAll = Object.values(counts).reduce((sum, count) => sum + count, 0);

  /** Chọn trạng thái ngay trên dòng: huỷ → hỏi lý do, "Chờ lấy hàng" → tạo vận đơn, còn lại → hỏi xác nhận rồi đổi. */
  async function changeStatus(order: Order, target: string) {
    if (target === "cancelled") return setCancelling(order);
    if (target === "awaiting_pickup" && order.status === "confirmed") return setWaybillFor(order);
    const from = FORWARD_PATH.indexOf(order.status);
    const to = FORWARD_PATH.indexOf(target as Order["status"]);
    const skipped = from >= 0 && to > from + 1 ? FORWARD_PATH.slice(from + 1, to + 1) : [];
    const label = ORDER_STATUS_TEXT[target as keyof typeof ORDER_STATUS_TEXT] ?? target;
    const pickupHandOver = order.deliveryMethod === "pickup" && target === "delivered";
    const ok = await orders.confirmChange({
      title: pickupHandOver ? "Khách nhận hàng tại cửa hàng" : "Đổi trạng thái đơn",
      message: pickupHandOver
        ? `Xác nhận khách đã nhận hàng đơn #${order.code ?? ""} tại cửa hàng${order.paymentMethod === "cod" && order.paymentStatus !== "paid" ? " và đã thu đủ tiền" : ""}?`
        : skipped.length
          ? `Chuyển đơn #${order.code ?? ""} sang "${label}"? Hệ thống sẽ tự đi qua các bước: ${skipped.map((step) => ORDER_STATUS_TEXT[step]).join(" → ")} (mỗi bước gửi thông báo cho khách như bình thường; không tạo vận đơn ViettelPost).`
          : `Chuyển đơn #${order.code ?? ""} sang "${label}"? Hệ thống sẽ thực hiện các bước đi kèm (thông báo khách, hoàn kho…).`,
      confirmLabel: pickupHandOver ? "Đã giao cho khách" : "Đổi trạng thái",
    });
    if (ok) await orders.changeOne(order._id, target);
  }

  return (
    <div className="w-full">
      {orders.dialog}
      {cancelling && (
        <PromptModal
          title={cancelling === "bulk" ? `Huỷ ${orders.selected.length} đơn hàng` : `Huỷ đơn #${cancelling.code ?? ""}`}
          message={
            cancelling === "bulk"
              ? "Đơn đã giao hoặc đã huỷ sẽ bị bỏ qua. Đơn đã thanh toán sẽ tạo khoản hoàn tiền."
              : "Đơn đã thanh toán sẽ tạo khoản hoàn tiền."
          }
          options={ADMIN_CANCEL_REASONS}
          required
          danger
          confirmLabel="Huỷ đơn"
          busy={orders.action.busy}
          onClose={() => setCancelling(null)}
          onConfirm={(reason) => {
            const target = cancelling;
            setCancelling(null);
            if (target === "bulk") void orders.bulkCancel(reason);
            else void orders.changeOne(target._id, "cancelled", reason);
          }}
        />
      )}
      {waybillFor && (
        <WaybillModal
          orderId={waybillFor._id}
          onClose={() => setWaybillFor(null)}
          onCreated={() => {
            setWaybillFor(null);
            orders.reload();
          }}
        />
      )}
      <AdminPageHeader
        title="Đơn hàng"
        description="Xác nhận đơn, tạo vận đơn ViettelPost và theo dõi giao hàng."
        actions={
          <div className="flex gap-2">
            <button type="button" onClick={orders.reload} className={adminSecondaryButtonClassName}>
              Làm mới
            </button>
            <Link href="/admin/orders/new" className={adminPrimaryButtonClassName}>
              Tạo đơn
            </Link>
          </div>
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
          <button
            type="button"
            className={adminSecondaryButtonClassName}
            disabled={orders.action.busy}
            onClick={() => void orders.bulkConfirm()}
          >
            Xác nhận đơn
          </button>
          <button
            type="button"
            className={adminSecondaryButtonClassName}
            disabled={orders.action.busy}
            onClick={() => void orders.bulkWaybills()}
          >
            Tạo vận đơn hàng loạt
          </button>
          <button
            type="button"
            className={adminDangerButtonClassName}
            disabled={orders.action.busy}
            onClick={() => setCancelling("bulk")}
          >
            Huỷ đơn
          </button>
          {isAdmin && (
            <button
              type="button"
              className={adminDangerButtonClassName}
              disabled={orders.action.busy}
              onClick={() => void orders.bulkDelete()}
            >
              Xoá đơn
            </button>
          )}
          <button type="button" className="text-[#2271b1] hover:underline" onClick={orders.clearSelection}>
            Bỏ chọn
          </button>
        </div>
      )}
      <OrdersTable
        orders={page?.data ?? []}
        loading={orders.loading}
        selected={orders.selected}
        busy={orders.action.busy}
        onChangeStatus={changeStatus}
        onToggle={orders.toggle}
        onToggleAll={orders.toggleAll}
        footer={
          <Pagination
            page={orders.page}
            pageSize={ORDERS_PAGE_SIZE}
            total={page?.total ?? 0}
            unit="đơn hàng"
            disabled={orders.loading}
            onPageChange={orders.setPage}
          />
        }
      />
    </div>
  );
}
