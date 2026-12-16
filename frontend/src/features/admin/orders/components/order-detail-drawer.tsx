"use client";

import Link from "next/link";
import { Img } from "@/components/ui/img";
import { canInvoice } from "@/features/orders/types";
import { formatDateTime, money } from "@/lib/format";
import { AdminAlert } from "../../components/admin-alert";
import { AdminBadge } from "../../components/admin-badge";
import { SlideOver } from "../../components/slide-over";
import { useOrderDetail } from "../hooks/useOrderDetail";
import { METHOD_TEXT, ORDER_STATUS_TEXT, ORDER_STATUS_TONE, PAYMENT_TEXT, PAYMENT_TONE } from "../order-labels";
import { OrderActions } from "./order-actions";

const Row = ({ label, children }: { label: string; children: React.ReactNode }) => (
  <div className="flex justify-between gap-4 py-1">
    <span className="text-[#646970]">{label}</span>
    <span className="text-right">{children}</span>
  </div>
);

/** Panel chi tiết đơn: khách, sản phẩm, tiền, vận chuyển, lịch sử, thao tác. */
export function OrderDetailDrawer({ id, onClose, onChanged }: { id: string; onClose: () => void; onChanged: () => void }) {
  const detail = useOrderDetail(id, onChanged);
  const { order } = detail;
  return (
    <SlideOver title={order ? `Đơn #${order.code ?? order._id.slice(-6)}` : "Đơn hàng"} subtitle={order && formatDateTime(order.createdAt)} onClose={onClose}>
      <div className="space-y-5 px-6 py-5 text-[13px]">
        {detail.error && <AdminAlert>{detail.error}</AdminAlert>}
        {detail.action.notice && (
          <AdminAlert tone={detail.action.notice.tone} onDismiss={detail.action.clear}>
            {detail.action.notice.text}
          </AdminAlert>
        )}
        {!order && !detail.error && <p className="text-[#646970]">Đang tải…</p>}
        {order && (
          <>
            <div className="flex flex-wrap items-center gap-2">
              <AdminBadge tone={ORDER_STATUS_TONE[order.status]}>{ORDER_STATUS_TEXT[order.status]}</AdminBadge>
              <AdminBadge tone={PAYMENT_TONE[order.paymentStatus]}>{PAYMENT_TEXT[order.paymentStatus]}</AdminBadge>
              <AdminBadge>{METHOD_TEXT[order.paymentMethod]}</AdminBadge>
            </div>
            {order.manualReview && <AdminAlert tone="warning">Cần đối soát: {order.manualReviewReason}</AdminAlert>}
            <OrderActions order={order} detail={detail} />
            {canInvoice(order) && (
              <Link className="inline-block text-[#2271b1] hover:underline" href={`/admin/orders/invoice?id=${order._id}`}>
                Xem / in hóa đơn
              </Link>
            )}

            <section>
              <h3 className="mb-2 font-semibold">Khách hàng</h3>
              {order.customer ? (
                <p>
                  <Link className="text-[#2271b1] hover:underline" href={`/admin/customers?id=${order.customer._id}`}>
                    {order.customer.name}
                  </Link>{" "}
                  · {order.customer.email} · {order.customer.phone}
                </p>
              ) : (
                <p className="text-[#646970]">Không tìm thấy tài khoản.</p>
              )}
              <p className="mt-1">
                Giao tới: <strong>{order.shippingAddress.receiver}</strong> · {order.shippingAddress.phone}
              </p>
              <p className="text-[#50575e]">
                {[order.shippingAddress.detail, order.shippingAddress.wardName, order.shippingAddress.provinceName].filter(Boolean).join(", ")}
              </p>
              {order.note && <p className="mt-1 text-[#50575e]">Ghi chú: {order.note}</p>}
            </section>

            <section>
              <h3 className="mb-2 font-semibold">Sản phẩm</h3>
              {order.items.map((item) => (
                <div key={item.sku} className="flex items-center gap-3 border-b border-[#f0f0f1] py-2">
                  {item.image ? <Img src={item.image} alt="" className="size-10 object-contain" /> : <span className="size-10 bg-[#f0f0f1]" />}
                  <div className="flex-1">
                    <div className="font-medium">{item.name}</div>
                    <div className="text-[12px] text-[#646970]">
                      {item.sku} · {[item.color, item.storage].filter(Boolean).join(" · ")} × {item.quantity}
                    </div>
                  </div>
                  <span>{money.format(item.price * item.quantity)}</span>
                </div>
              ))}
              <div className="mt-2">
                <Row label="Tạm tính">{money.format(order.subtotal ?? 0)}</Row>
                {order.discount > 0 && <Row label={`Giảm giá ${order.couponCode ?? ""}`}>−{money.format(order.discount)}</Row>}
                <Row label="Phí vận chuyển">
                  {money.format(order.shippingFee ?? 0)}
                  {order.shippingDiscount ? ` (giảm ${money.format(order.shippingDiscount)} — ${order.shippingRuleName})` : ""}
                </Row>
                <Row label="Tổng cộng">
                  <strong>{money.format(order.totalPrice)}</strong>
                </Row>
                {order.paymentMethod === "bank" && <Row label="Đã nhận">{money.format(order.receivedAmount ?? 0)}</Row>}
              </div>
            </section>

            <section>
              <h3 className="mb-2 font-semibold">Vận chuyển</h3>
              <Row label="Dịch vụ">{order.shipping?.serviceName ?? order.shipping?.serviceCode ?? "—"}</Row>
              <Row label="Mã vận đơn">{order.shipment?.trackingCode ?? "—"}</Row>
              {order.shipment?.statusName && <Row label="Trạng thái VTP">{order.shipment.statusName}</Row>}
              {order.shipment?.cancelledTrackingCodes?.length ? <Row label="Vận đơn đã huỷ">{order.shipment.cancelledTrackingCodes.join(", ")}</Row> : null}
            </section>

            <section>
              <h3 className="mb-2 font-semibold">Lịch sử</h3>
              <ol className="space-y-2 border-l border-[#dcdcde] pl-4">
                {[...(order.statusHistory ?? [])].reverse().map((entry, index) => (
                  <li key={index}>
                    <div className="font-medium">{ORDER_STATUS_TEXT[entry.status as keyof typeof ORDER_STATUS_TEXT] ?? entry.status}</div>
                    <div className="text-[12px] text-[#646970]">
                      {formatDateTime(entry.at)}
                      {entry.by ? ` · ${entry.by}` : ""}
                    </div>
                    {entry.note && <div className="text-[12px]">{entry.note}</div>}
                  </li>
                ))}
                {(order.shipment?.events ?? []).map((event, index) => (
                  <li key={`e${index}`}>
                    <div className="font-medium">ViettelPost: {event.statusName ?? event.statusCode}</div>
                    <div className="text-[12px] text-[#646970]">{formatDateTime(event.at)}</div>
                    {event.note && <div className="text-[12px]">{event.note}</div>}
                  </li>
                ))}
              </ol>
            </section>
          </>
        )}
      </div>
    </SlideOver>
  );
}
