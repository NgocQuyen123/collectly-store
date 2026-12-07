import type { ReactNode } from "react";
import { formatDateTime, money } from "@/lib/format";
import type { AdminOrder } from "../../api";
import { SlideOver } from "../../components/slide-over";
import { orderStatusLabel } from "../order-labels";
import { PaymentBadge } from "./payment-badge";

/** Panel chi tiết một đơn hàng: trạng thái, khách hàng, sản phẩm, giao dịch. */
export function OrderDetailDrawer({ order, onClose }: { order: AdminOrder; onClose: () => void }) {
  return (
    <SlideOver
      title={`Đơn hàng ${order.code || order._id}`}
      subtitle={`Tạo lúc ${formatDateTime(order.createdAt)}`}
      onClose={onClose}
    >
      <div className="space-y-5 p-6 text-sm">
        {order.manualReview && (
          <div className="border-l-4 border-[#dba617] bg-[#fcf9e8] p-3 text-[#3c434a]">
            Đơn cần quản trị viên kiểm tra thủ công. {order.manualReviewReason}
          </div>
        )}
        <OrderStatusGrid order={order} />
        <DetailSection title="Khách hàng & giao hàng">
          <div className="rounded border border-[#dcdcde] p-4 leading-6">
            <div className="font-medium">{order.shippingAddress?.receiver}</div>
            <div>{order.shippingAddress?.phone}</div>
            <div>{order.shippingAddress?.detail}</div>
          </div>
        </DetailSection>
        <DetailSection title="Sản phẩm">
          <OrderItems order={order} />
        </DetailSection>
        <DetailSection title="Giao dịch">
          <OrderTransaction order={order} />
        </DetailSection>
      </div>
    </SlideOver>
  );
}

function DetailSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div>
      <h3 className="mb-2 font-semibold">{title}</h3>
      {children}
    </div>
  );
}

function OrderStatusGrid({ order }: { order: AdminOrder }) {
  return (
    <div className="grid grid-cols-2 gap-4 rounded border border-[#dcdcde] p-4">
      <StatusCell label="Thanh toán">
        <PaymentBadge status={order.paymentStatus} />
      </StatusCell>
      <StatusCell label="Xử lý đơn">
        <span className="font-medium">{orderStatusLabel(order.status)}</span>
      </StatusCell>
      <StatusCell label="Phương thức">
        {order.paymentMethod === "bank" ? "Chuyển khoản" : order.paymentMethod}
      </StatusCell>
      <StatusCell label="Nguồn">{order.source || "—"}</StatusCell>
    </div>
  );
}

function StatusCell({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div>
      <div className="text-xs text-[#646970]">{label}</div>
      <div className="mt-1">{children}</div>
    </div>
  );
}

function OrderItems({ order }: { order: AdminOrder }) {
  return (
    <div className="divide-y divide-[#dcdcde] rounded border border-[#dcdcde]">
      {(order.items || []).map((item, index) => (
        <div key={`${item.sku}-${index}`} className="flex justify-between gap-4 p-3">
          <div>
            <div className="font-medium">{item.name}</div>
            <div className="mt-1 text-xs text-[#646970]">
              SKU: {item.sku}
              {item.color ? ` · ${item.color}` : ""}
              {item.storage ? ` · ${item.storage}` : ""} · SL: {item.quantity}
            </div>
          </div>
          <div className="whitespace-nowrap text-right">{money.format(item.price * item.quantity || 0)}</div>
        </div>
      ))}
      <div className="flex justify-between p-3 font-semibold">
        <span>Tổng tiền</span>
        <span>{money.format(order.totalPrice || 0)}</span>
      </div>
    </div>
  );
}

function OrderTransaction({ order }: { order: AdminOrder }) {
  const rows: [string, ReactNode][] = [
    ["Thời điểm thanh toán", formatDateTime(order.paidAt)],
    ["Tiền đã nhận", order.receivedAmount == null ? "—" : money.format(order.receivedAmount || 0)],
    ["SePay transaction ID", order.sepayTransactionId || "—"],
    ["Mã tham chiếu", order.referenceCode || "—"],
    ["Hạn thanh toán", formatDateTime(order.expiresAt)],
  ];
  return (
    <dl className="grid grid-cols-[150px_1fr] gap-y-2 rounded border border-[#dcdcde] p-4 text-[13px]">
      {rows.map(([label, value]) => (
        <div key={label} className="contents">
          <dt className="text-[#646970]">{label}</dt>
          <dd className="break-all">{value}</dd>
        </div>
      ))}
    </dl>
  );
}
