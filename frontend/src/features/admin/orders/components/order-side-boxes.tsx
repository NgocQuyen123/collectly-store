import Link from "next/link";
import { formatDateTime, money } from "@/lib/format";
import { MetaBox } from "../../components/meta-box";
import { METHOD_TEXT, PAYMENT_TEXT } from "../order-labels";
import { CHANNEL_TEXT, type AdminOrderDetail } from "../types";
import { InfoRow } from "./info-row";

/** Cột phải trang chi tiết: khách hàng, giao hàng, thanh toán, vận chuyển. */
export function OrderSideBoxes({ order }: { order: AdminOrderDetail }) {
  const address = order.shippingAddress;
  const shipment = order.shipment;
  const remittance = order.codRemittance;
  const pickup = order.deliveryMethod === "pickup";
  return (
    <>
      <MetaBox title="Khách hàng">
        {order.customer ? (
          <>
            <Link className="text-[#2271b1] hover:underline" href={`/admin/customers?id=${order.customer._id}`}>
              {order.customer.name}
            </Link>
            <div className="text-[#50575e]">{order.customer.email}</div>
            <div className="text-[#50575e]">{order.customer.phone}</div>
          </>
        ) : (
          <p className="text-[#646970]">Không tìm thấy tài khoản.</p>
        )}
      </MetaBox>

      <MetaBox title={pickup ? "Nhận tại cửa hàng" : "Địa chỉ giao hàng"}>
        <div className="font-medium">
          {address.receiver} · {address.phone}
        </div>
        {!pickup && (
          <div className="text-[#50575e]">
            {[address.detail, address.wardName, address.provinceName].filter(Boolean).join(", ")}
          </div>
        )}
        {order.channel && order.channel !== "web" && (
          <div className="mt-2 text-[#50575e]">
            Đơn tạo tay qua {CHANNEL_TEXT[order.channel]}
            {order.createdBy ? ` bởi ${order.createdBy}` : ""}
          </div>
        )}
        {order.note && <div className="mt-2 text-[#50575e]">Ghi chú: {order.note}</div>}
      </MetaBox>

      <MetaBox title="Thanh toán">
        <InfoRow label="Hình thức">{METHOD_TEXT[order.paymentMethod]}</InfoRow>
        <InfoRow label="Trạng thái">{PAYMENT_TEXT[order.paymentStatus]}</InfoRow>
        {order.paidAt && <InfoRow label="Thanh toán lúc">{formatDateTime(order.paidAt)}</InfoRow>}
        {order.paymentMethod === "bank" && <InfoRow label="Đã nhận">{money.format(order.receivedAmount ?? 0)}</InfoRow>}
        {order.status === "awaiting_payment" && order.expiresAt && (
          <InfoRow label="Hạn thanh toán">{formatDateTime(order.expiresAt)}</InfoRow>
        )}
        {order.sepayTransactionId && <InfoRow label="Mã giao dịch">{order.sepayTransactionId}</InfoRow>}
        {order.referenceCode && <InfoRow label="Mã tham chiếu">{order.referenceCode}</InfoRow>}
        {order.paymentMethod === "cod" && !pickup && (
          <InfoRow label="ViettelPost đã chuyển">
            {remittance ? `${money.format(remittance.amount)} · ${formatDateTime(remittance.remittedAt)}` : "Chưa"}
          </InfoRow>
        )}
      </MetaBox>

      {!pickup && (
        <MetaBox title="Vận chuyển">
          <InfoRow label="Dịch vụ">{order.shipping?.serviceName ?? order.shipping?.serviceCode ?? "—"}</InfoRow>
          <InfoRow label="Mã vận đơn">
            {shipment?.trackingCode ??
              (shipment?.exportStatus === "pending"
                ? "Chờ xuất file Excel"
                : shipment?.exportStatus === "exported"
                  ? "Đã import, chờ nhập mã"
                  : "—")}
          </InfoRow>
          {shipment?.statusName && <InfoRow label="Trạng thái vận đơn">{shipment.statusName}</InfoRow>}
          {shipment?.fee ? <InfoRow label="Cước ViettelPost">{money.format(shipment.fee)}</InfoRow> : null}
          {order.totalWeight ? <InfoRow label="Khối lượng">{order.totalWeight} g</InfoRow> : null}
          {order.deliveredAt && <InfoRow label="Giao lúc">{formatDateTime(order.deliveredAt)}</InfoRow>}
          {shipment?.cancelledTrackingCodes?.length ? (
            <InfoRow label="Vận đơn đã huỷ">{shipment.cancelledTrackingCodes.join(", ")}</InfoRow>
          ) : null}
        </MetaBox>
      )}
    </>
  );
}
