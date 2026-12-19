"use client";

import { useState } from "react";
import { PromptModal } from "../../components/prompt-modal";
import {
  adminDangerButtonClassName,
  adminPrimaryButtonClassName,
  adminSecondaryButtonClassName,
} from "../../components/form-styles";
import { adminStatusTargets, ADMIN_CANCEL_REASONS, ORDER_STATUS_TEXT } from "../order-labels";
import type { useOrderDetail } from "../hooks/useOrderDetail";
import type { AdminOrderDetail } from "../types";
import { WaybillModal } from "./waybill-modal";

type Detail = ReturnType<typeof useOrderDetail>;
type Dialog =
  | "cancel"
  | "status"
  | "waybill"
  | "cancelWaybill"
  | "shipping"
  | "delivered"
  | "returning"
  | "returned"
  | "handover"
  | null;

/** Nút thao tác theo trạng thái đơn (UC27 xác nhận/huỷ, UC28 vận đơn, cập nhật thủ công, giao tại quầy). */
export function OrderActions({ order, detail }: { order: AdminOrderDetail; detail: Detail }) {
  const [dialog, setDialog] = useState<Dialog>(null);
  const busy = detail.action.busy;
  const close = () => setDialog(null);
  const done = (ok: boolean) => ok && close();
  const bankUnpaid = order.paymentMethod === "bank" && order.paymentStatus !== "paid";
  const pickup = order.deliveryMethod === "pickup";
  const s = order.status;
  const [target, setTarget] = useState("");
  const targets = adminStatusTargets(order);

  return (
    <div className="flex flex-wrap gap-2">
      {s === "pending" && (
        <button
          type="button"
          className={adminPrimaryButtonClassName}
          disabled={busy || bankUnpaid}
          onClick={() => void detail.confirm()}
          title={bankUnpaid ? "Đơn chuyển khoản chưa thanh toán" : undefined}
        >
          Xác nhận đơn
        </button>
      )}
      {s === "confirmed" && !pickup && (
        <button
          type="button"
          className={adminPrimaryButtonClassName}
          disabled={busy}
          onClick={() => setDialog("waybill")}
        >
          Tạo vận đơn
        </button>
      )}
      {s === "confirmed" && pickup && (
        <button
          type="button"
          className={adminPrimaryButtonClassName}
          disabled={busy}
          onClick={() => setDialog("handover")}
        >
          Khách đã nhận hàng
        </button>
      )}
      {s === "awaiting_pickup" && (
        <>
          <button
            type="button"
            className={adminSecondaryButtonClassName}
            disabled={busy}
            onClick={() => void detail.print()}
          >
            In vận đơn
          </button>
          <button
            type="button"
            className={adminSecondaryButtonClassName}
            disabled={busy}
            onClick={() => setDialog("cancelWaybill")}
          >
            Huỷ vận đơn
          </button>
          <button
            type="button"
            className={adminSecondaryButtonClassName}
            disabled={busy}
            onClick={() => setDialog("shipping")}
          >
            Đánh dấu đang giao
          </button>
        </>
      )}
      {s === "shipping" && (
        <>
          <button
            type="button"
            className={adminPrimaryButtonClassName}
            disabled={busy}
            onClick={() => setDialog("delivered")}
          >
            Đánh dấu đã giao
          </button>
          <button
            type="button"
            className={adminSecondaryButtonClassName}
            disabled={busy}
            onClick={() => setDialog("returning")}
          >
            Giao thất bại / hoàn hàng
          </button>
        </>
      )}
      {s === "returning" && (
        <button
          type="button"
          className={adminPrimaryButtonClassName}
          disabled={busy}
          onClick={() => setDialog("returned")}
        >
          Đã nhận hàng hoàn
        </button>
      )}
      {["awaiting_payment", "pending", "confirmed", "awaiting_pickup"].includes(s) && (
        <button
          type="button"
          className={adminDangerButtonClassName}
          disabled={busy}
          onClick={() => setDialog("cancel")}
        >
          Huỷ đơn
        </button>
      )}

      {targets.length > 0 && (
        <div className="flex items-center gap-2">
          <select
            className="rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm"
            value={target}
            disabled={busy}
            onChange={(event) => setTarget(event.target.value)}
            aria-label="Đổi trạng thái đơn"
          >
            <option value="">Đổi trạng thái…</option>
            {targets.map((t) => (
              <option key={t} value={t}>
                {ORDER_STATUS_TEXT[t]}
              </option>
            ))}
          </select>
          <button
            type="button"
            className={adminSecondaryButtonClassName}
            disabled={busy || !target}
            onClick={() => setDialog("status")}
          >
            Áp dụng
          </button>
        </div>
      )}

      {dialog === "status" && target && (
        <PromptModal
          title={`Chuyển đơn sang "${ORDER_STATUS_TEXT[target as keyof typeof ORDER_STATUS_TEXT]}"`}
          message="Hệ thống thực hiện đúng các bước đi kèm (hoàn kho, thông báo khách, hoàn tiền…) như khi dùng nút riêng."
          options={target === "cancelled" ? ADMIN_CANCEL_REASONS : undefined}
          required={target === "cancelled"}
          danger={target === "cancelled"}
          busy={busy}
          confirmLabel="Xác nhận đổi"
          onClose={close}
          onConfirm={(note) =>
            void detail.changeStatus(target, note || undefined).then((ok) => {
              if (ok) setTarget("");
              done(ok);
            })
          }
        />
      )}
      {dialog === "waybill" && (
        <WaybillModal
          orderId={order._id}
          onClose={close}
          onCreated={() => {
            close();
            detail.afterWaybill();
          }}
        />
      )}
      {dialog === "cancel" && (
        <PromptModal
          title="Huỷ đơn hàng"
          message="Tồn kho và mã giảm giá sẽ được hoàn lại; nếu khách đã chuyển khoản, hệ thống tạo yêu cầu hoàn tiền. Đơn đã có vận đơn sẽ được huỷ vận đơn trước."
          options={ADMIN_CANCEL_REASONS}
          required
          danger
          busy={busy}
          confirmLabel="Huỷ đơn"
          onClose={close}
          onConfirm={(reason) => void detail.cancel(reason).then(done)}
        />
      )}
      {dialog === "cancelWaybill" && (
        <PromptModal
          title="Huỷ vận đơn"
          message="Chỉ huỷ được khi bưu tá chưa lấy hàng."
          busy={busy}
          danger
          confirmLabel="Huỷ vận đơn"
          onClose={close}
          onConfirm={(note) => void detail.cancelWaybill(note || undefined).then(done)}
        />
      )}
      {(dialog === "shipping" || dialog === "delivered" || dialog === "returning") && (
        <PromptModal
          title="Cập nhật trạng thái giao hàng thủ công"
          message="Dùng khi ViettelPost không gửi cập nhật tự động. Ghi chú sẽ hiển thị trong hành trình đơn."
          busy={busy}
          confirmLabel="Cập nhật"
          onClose={close}
          onConfirm={(note) => void detail.setShipping(dialog, note || undefined).then(done)}
        />
      )}
      {dialog === "handover" && (
        <PromptModal
          title="Khách nhận hàng tại cửa hàng"
          message={
            order.paymentMethod === "cod" && order.paymentStatus !== "paid"
              ? 'Đơn chuyển sang "Đã giao" và ghi nhận đã thu đủ tiền của khách.'
              : 'Đơn chuyển sang "Đã giao".'
          }
          busy={busy}
          confirmLabel="Đã giao cho khách"
          onClose={close}
          onConfirm={(note) => void detail.changeStatus("delivered", note || undefined).then(done)}
        />
      )}
      {dialog === "returned" && (
        <PromptModal
          title="Xác nhận đã nhận hàng hoàn"
          message="Hàng được cộng lại tồn kho; nếu khách đã thanh toán, hệ thống tạo yêu cầu hoàn tiền."
          busy={busy}
          confirmLabel="Xác nhận"
          onClose={close}
          onConfirm={(note) => void detail.returnReceived(note || undefined).then(done)}
        />
      )}
    </div>
  );
}
