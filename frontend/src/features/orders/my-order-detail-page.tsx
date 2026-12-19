"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useState } from "react";
import { ErrorMessage, InfoMessage, LoadingMessage, SuccessMessage } from "@/components/feedback";
import { formatDateTime, money } from "@/lib/format";
import { CancelOrderModal } from "./components/cancel-order-modal";
import { EditDeliveryModal } from "./components/edit-delivery-modal";
import { OrderItems } from "./components/order-items";
import { OrderProgress, OrderTimeline } from "./components/order-timeline";
import { ReorderNotice } from "./components/reorder-notice";
import { editResultText, isPickupOrder } from "./edit-delivery-model";
import { useMyOrder } from "./hooks/useMyOrder";
import { useReorder } from "./hooks/useReorder";
import { ORDER_STATUS_BADGE, ORDER_STATUS_LABELS, PAYMENT_METHOD_LABELS, PAYMENT_STATUS_LABELS } from "./order-labels";
import { canInvoice } from "./types";

/** Chi tiết đơn của tôi (UC17): tiến trình, hành trình vận đơn, sửa thông tin nhận, huỷ đơn, thanh toán lại. */
export function MyOrderDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { data: order, error, reload, setData } = useMyOrder(id);
  const [cancelling, setCancelling] = useState(false);
  const [editing, setEditing] = useState(false);
  const [edited, setEdited] = useState("");
  const again = useReorder(id);

  if (error) return <ErrorMessage>{error}</ErrorMessage>;
  if (!order) return <LoadingMessage label="Đang tải đơn hàng…" />;
  const address = order.shippingAddress;
  const pickup = isPickupOrder(order);

  return (
    <div className="stack">
      <Link className="text-link small" href="/tai-khoan/don-hang">
        ‹ Đơn hàng của tôi
      </Link>
      <div className="row-between">
        <h1>Đơn #{order.code ?? order._id.slice(-6).toUpperCase()}</h1>
        <span className={`badge ${ORDER_STATUS_BADGE[order.status]}`}>{ORDER_STATUS_LABELS[order.status]}</span>
      </div>
      <p className="muted small">Đặt lúc {formatDateTime(order.createdAt)}</p>

      <OrderProgress status={order.status} />

      {order.status === "awaiting_payment" && order.expiresAt && (
        <InfoMessage>
          Đơn đang chờ chuyển khoản. Hạn thanh toán: <strong>{formatDateTime(order.expiresAt)}</strong>. Quá hạn đơn sẽ
          tự huỷ.
        </InfoMessage>
      )}
      {order.manualReview && (
        <InfoMessage>Số tiền chuyển khoản chưa khớp, cửa hàng đang đối soát và sẽ liên hệ với bạn.</InfoMessage>
      )}
      {order.status === "cancelled" && order.cancelReason && (
        <InfoMessage>
          Đơn đã huỷ{order.cancelledAt ? ` lúc ${formatDateTime(order.cancelledAt)}` : ""}. Lý do: {order.cancelReason}
        </InfoMessage>
      )}

      <div className="row">
        {order.canReturn && (
          <Link className="button button-outline" href={`/tai-khoan/doi-tra/tao-moi?orderId=${order._id}`}>
            Yêu cầu trả hàng / hoàn tiền
          </Link>
        )}
        {order.returnRefund && (
          <Link className="button button-outline" href="/tai-khoan/hoan-tien">
            {order.returnRefund.status === "completed" ? "Đã hoàn tiền trả hàng" : "Đang chờ hoàn tiền"} · {money.format(order.returnRefund.amount)}
          </Link>
        )}
        {order.canPay && (
          <Link className="button button-primary" href={`/thanh-toan/${order._id}`}>
            Thanh toán ngay
          </Link>
        )}
        {order.canEdit && (
          <button type="button" className="button button-outline" onClick={() => setEditing(true)}>
            Sửa thông tin nhận hàng
          </button>
        )}
        {order.canCancel && (
          <button type="button" className="button button-outline" onClick={() => setCancelling(true)}>
            Huỷ đơn
          </button>
        )}
        <button
          type="button"
          className="button button-outline"
          disabled={again.busy}
          onClick={() => void again.reorder()}
        >
          {again.busy ? "Đang thêm…" : "Mua lại"}
        </button>
        {canInvoice(order) && (
          <Link className="button button-outline" href={`/tai-khoan/don-hang/${order._id}/hoa-don`}>
            Xem hóa đơn
          </Link>
        )}
      </div>
      {edited && <SuccessMessage>{edited}</SuccessMessage>}
      {again.error && <ErrorMessage>{again.error}</ErrorMessage>}
      {again.result && <ReorderNotice result={again.result} />}

      <section className="card card-padded">
        <h2 className="card-title">Sản phẩm</h2>
        <OrderItems items={order.items} reviewable={order.canReview} />
        <dl className="info-list" style={{ marginTop: 16 }}>
          <div>
            <dt>Tạm tính</dt>
            <dd>{money.format(order.subtotal ?? 0)}</dd>
          </div>
          {order.discount > 0 && (
            <div>
              <dt>Giảm giá {order.couponCode ? `(${order.couponCode})` : ""}</dt>
              <dd className="text-success">−{money.format(order.discount)}</dd>
            </div>
          )}
          <div>
            <dt>Phí vận chuyển</dt>
            <dd>
              {order.shippingDiscount ? (
                <>
                  <del className="muted">{money.format(order.shippingFeeOriginal ?? 0)}</del>{" "}
                </>
              ) : null}
              {order.shippingFee ? money.format(order.shippingFee) : "Miễn phí"}
            </dd>
          </div>
          <div>
            <dt>Tổng cộng</dt>
            <dd>{money.format(order.totalPrice)}</dd>
          </div>
          <div>
            <dt>Thanh toán</dt>
            <dd>
              {PAYMENT_METHOD_LABELS[order.paymentMethod]} · {PAYMENT_STATUS_LABELS[order.paymentStatus]}
            </dd>
          </div>
        </dl>
      </section>

      <section className="card card-padded">
        <h2 className="card-title">{pickup ? "Nhận tại cửa hàng" : "Giao hàng"}</h2>
        <p>
          <strong>{address.receiver}</strong> · {address.phone}
        </p>
        {!pickup && (
          <p className="muted">{[address.detail, address.wardName, address.provinceName].filter(Boolean).join(", ")}</p>
        )}
        {!pickup && order.shipping?.serviceName && <p className="small muted">Dịch vụ: {order.shipping.serviceName}</p>}
        {order.shipment?.trackingCode && (
          <p className="small">
            Mã vận đơn ViettelPost: <strong>{order.shipment.trackingCode}</strong>
          </p>
        )}
        {order.note && <p className="small muted">Ghi chú: {order.note}</p>}
      </section>

      <section className="card card-padded">
        <h2 className="card-title">Hành trình đơn hàng</h2>
        <OrderTimeline order={order} />
      </section>

      {editing && (
        <EditDeliveryModal
          order={order}
          onClose={() => setEditing(false)}
          onDone={(result) => {
            setEditing(false);
            setData(result.order);
            setEdited(editResultText(result));
          }}
        />
      )}
      {cancelling && (
        <CancelOrderModal
          order={order}
          onClose={() => setCancelling(false)}
          onDone={() => {
            setCancelling(false);
            reload();
          }}
        />
      )}
    </div>
  );
}
