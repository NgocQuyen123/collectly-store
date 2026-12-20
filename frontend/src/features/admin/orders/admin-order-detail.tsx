"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { canInvoice } from "@/features/orders/types";
import { formatDateTime } from "@/lib/format";
import { useRealtime } from "@/lib/realtime";
import { AdminAlert } from "../components/admin-alert";
import { AdminBadge } from "../components/admin-badge";
import { AdminPageHeader } from "../components/admin-page-header";
import { adminSecondaryButtonClassName } from "../components/form-styles";
import { useAdminAccess } from "../shell/hooks/useAdminAccess";
import { adminOrderEditPath } from "./api";
import { OrderActions } from "./components/order-actions";
import { OrderHistoryBox } from "./components/order-history-box";
import { OrderItemsBox } from "./components/order-items-box";
import { OrderRefundsBox } from "./components/order-refunds-box";
import { OrderSideBoxes } from "./components/order-side-boxes";
import { useOrderDetail } from "./hooks/useOrderDetail";
import { canEditOrder } from "./order-edit-model";
import {
  DELIVERY_TEXT,
  METHOD_TEXT,
  ORDER_STATUS_TEXT,
  ORDER_STATUS_TONE,
  PAYMENT_TEXT,
  PAYMENT_TONE,
} from "./order-labels";
import { CHANNEL_TEXT } from "./types";

/** Trang chi tiết một đơn hàng (`/admin/orders/detail?id=`): toàn bộ thông tin và thao tác xử lý. */
export function AdminOrderDetail() {
  const params = useSearchParams();
  const id = params.get("id") ?? "";
  if (!id) return <AdminAlert>Thiếu mã đơn hàng.</AdminAlert>;
  return <OrderDetailContent key={id} id={id} edited={params.get("edited") === "1"} />;
}

function OrderDetailContent({ id, edited }: { id: string; edited: boolean }) {
  const detail = useOrderDetail(id);
  const { can } = useAdminAccess();
  const [showEdited, setShowEdited] = useState(edited);
  useRealtime("notification", detail.reload);
  const { order } = detail;

  return (
    <div className="w-full text-[13px]">
      <Link className="mb-3 inline-block text-[#2271b1] hover:underline" href="/admin/orders">
        ‹ Danh sách đơn hàng
      </Link>
      {detail.error && <AdminAlert>{detail.error}</AdminAlert>}
      {showEdited && (
        <AdminAlert tone="success" onDismiss={() => setShowEdited(false)}>
          Đã cập nhật đơn hàng và thông báo cho khách.
          {order && canInvoice(order)
            ? " Đơn đã có hóa đơn: nếu tiền / sản phẩm thay đổi, hãy huỷ và phát hành lại hóa đơn."
            : ""}
        </AdminAlert>
      )}
      {detail.action.notice && (
        <AdminAlert tone={detail.action.notice.tone} onDismiss={detail.action.clear}>
          {detail.action.notice.text}
        </AdminAlert>
      )}
      {!order && !detail.error && <p className="text-[#646970]">Đang tải…</p>}
      {order && (
        <>
          <AdminPageHeader
            title={`Đơn #${order.code ?? order._id.slice(-6)}`}
            description={`Đặt lúc ${formatDateTime(order.createdAt)}${order.createdBy ? ` · tạo bởi ${order.createdBy}` : ""}`}
            actions={
              <div className="flex gap-2">
                {canEditOrder(order) && (
                  <Link className={adminSecondaryButtonClassName} href={adminOrderEditPath(order._id)}>
                    Sửa đơn
                  </Link>
                )}
                {canInvoice(order) && (
                  <Link className={adminSecondaryButtonClassName} href={`/admin/orders/invoice?id=${order._id}`}>
                    Hóa đơn
                  </Link>
                )}
              </div>
            }
          />
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <AdminBadge tone={ORDER_STATUS_TONE[order.status]}>{ORDER_STATUS_TEXT[order.status]}</AdminBadge>
              <AdminBadge tone={PAYMENT_TONE[order.paymentStatus]}>{PAYMENT_TEXT[order.paymentStatus]}</AdminBadge>
              {order.returnRefund && (
                <AdminBadge tone={order.returnRefund.status === "completed" ? "green" : "yellow"}>
                  {order.returnRefund.status === "completed" ? "Đã hoàn tiền trả hàng" : "Chờ hoàn tiền trả hàng"}
                </AdminBadge>
              )}
              <AdminBadge>{METHOD_TEXT[order.paymentMethod]}</AdminBadge>
              {order.deliveryMethod === "pickup" && <AdminBadge>{DELIVERY_TEXT.pickup}</AdminBadge>}
              {order.channel && order.channel !== "web" && (
                <AdminBadge tone="blue">Kênh: {CHANNEL_TEXT[order.channel]}</AdminBadge>
              )}
            </div>
            <OrderActions order={order} detail={detail} />
          </div>
          {order.manualReview && <AdminAlert tone="warning">Cần đối soát: {order.manualReviewReason}</AdminAlert>}
          {order.cancelReason && (
            <AdminAlert tone="warning">
              Đơn đã huỷ{order.cancelledAt ? ` lúc ${formatDateTime(order.cancelledAt)}` : ""}. Lý do:{" "}
              {order.cancelReason}
            </AdminAlert>
          )}
          <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1fr)_380px]">
            <div className="space-y-4">
              <OrderItemsBox order={order} />
              <OrderHistoryBox order={order} />
            </div>
            <div className="space-y-4">
              <OrderSideBoxes order={order} />
              {can("payments") && (order.paymentStatus === "paid" || (order.receivedAmount ?? 0) > 0) && (
                <OrderRefundsBox
                  orderId={order._id}
                  reloadKey={order.updatedAt ?? ""}
                  onNotice={(text) => detail.action.setNotice({ tone: "success", text })}
                />
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
