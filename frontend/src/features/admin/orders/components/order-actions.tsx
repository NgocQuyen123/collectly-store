"use client";

import { useState } from "react";
import type { Order } from "@/features/orders/types";
import { PromptModal } from "../../components/prompt-modal";
import { adminDangerButtonClassName, adminPrimaryButtonClassName, adminSecondaryButtonClassName } from "../../components/form-styles";
import { ADMIN_CANCEL_REASONS } from "../order-labels";
import type { useOrderDetail } from "../hooks/useOrderDetail";
import { WaybillModal } from "./waybill-modal";

type Detail = ReturnType<typeof useOrderDetail>;
type Dialog = "cancel" | "waybill" | "cancelWaybill" | "shipping" | "delivered" | "returning" | "returned" | null;

/** Nút thao tác theo trạng thái đơn (UC27 xác nhận/huỷ, UC28 vận đơn, cập nhật thủ công). */
export function OrderActions({ order, detail }: { order: Order; detail: Detail }) {
  const [dialog, setDialog] = useState<Dialog>(null);
  const busy = detail.action.busy;
  const close = () => setDialog(null);
  const done = (ok: boolean) => ok && close();
  const bankUnpaid = order.paymentMethod === "bank" && order.paymentStatus !== "paid";
  const s = order.status;

  return (
    <div className="flex flex-wrap gap-2">
      {s === "pending" && (
        <button type="button" className={adminPrimaryButtonClassName} disabled={busy || bankUnpaid} onClick={() => void detail.confirm()} title={bankUnpaid ? "Đơn chuyển khoản chưa thanh toán" : undefined}>
          Xác nhận đơn
        </button>
      )}
      {s === "confirmed" && (
        <button type="button" className={adminPrimaryButtonClassName} disabled={busy} onClick={() => setDialog("waybill")}>
          Tạo vận đơn
        </button>
      )}
      {s === "awaiting_pickup" && (
        <>
          <button type="button" className={adminSecondaryButtonClassName} disabled={busy} onClick={() => void detail.print()}>
            In vận đơn
          </button>
          <button type="button" className={adminSecondaryButtonClassName} disabled={busy} onClick={() => setDialog("cancelWaybill")}>
            Huỷ vận đơn
          </button>
          <button type="button" className={adminSecondaryButtonClassName} disabled={busy} onClick={() => setDialog("shipping")}>
            Đánh dấu đang giao
          </button>
        </>
      )}
      {s === "shipping" && (
        <>
          <button type="button" className={adminPrimaryButtonClassName} disabled={busy} onClick={() => setDialog("delivered")}>
            Đánh dấu đã giao
          </button>
          <button type="button" className={adminSecondaryButtonClassName} disabled={busy} onClick={() => setDialog("returning")}>
            Giao thất bại / hoàn hàng
          </button>
        </>
      )}
      {s === "returning" && (
        <button type="button" className={adminPrimaryButtonClassName} disabled={busy} onClick={() => setDialog("returned")}>
          Đã nhận hàng hoàn
        </button>
      )}
      {["awaiting_payment", "pending", "confirmed", "awaiting_pickup"].includes(s) && (
        <button type="button" className={adminDangerButtonClassName} disabled={busy} onClick={() => setDialog("cancel")}>
          Huỷ đơn
        </button>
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
        <PromptModal title="Huỷ vận đơn" message="Chỉ huỷ được khi bưu tá chưa lấy hàng." busy={busy} danger confirmLabel="Huỷ vận đơn" onClose={close} onConfirm={(note) => void detail.cancelWaybill(note || undefined).then(done)} />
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
      {dialog === "returned" && (
        <PromptModal title="Xác nhận đã nhận hàng hoàn" message="Hàng được cộng lại tồn kho; nếu khách đã thanh toán, hệ thống tạo yêu cầu hoàn tiền." busy={busy} confirmLabel="Xác nhận" onClose={close} onConfirm={(note) => void detail.returnReceived(note || undefined).then(done)} />
      )}
    </div>
  );
}
