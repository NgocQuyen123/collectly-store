"use client";

import { ErrorMessage, InfoMessage } from "@/components/feedback";
import { RefundAccountFields } from "@/components/refund-account-fields";
import { Modal } from "@/components/ui/modal";
import { useCancelOrder } from "../hooks/useCancelOrder";
import { CUSTOMER_CANCEL_REASONS, type CustomerOrderDetail } from "../types";

type Props = { order: CustomerOrderDetail; onClose: () => void; onDone: () => void };

export function CancelOrderModal({ order, onClose, onDone }: Props) {
  const form = useCancelOrder(order, onDone);
  return (
    <Modal
      title="Huỷ đơn hàng"
      onClose={onClose}
      footer={
        <>
          <button type="button" className="button button-secondary" onClick={onClose}>
            Giữ đơn
          </button>
          <button type="button" className="button button-danger" disabled={form.saving} onClick={() => void form.submit()}>
            {form.saving ? "Đang huỷ…" : "Xác nhận huỷ"}
          </button>
        </>
      }
    >
      <div className="stack">
        <div className="choice-list" role="radiogroup" aria-label="Lý do huỷ">
          {CUSTOMER_CANCEL_REASONS.map((reason) => (
            <label key={reason} className={`choice-card${form.reason === reason ? " selected" : ""}`}>
              <input
                type="radio"
                name="cancel-reason"
                checked={form.reason === reason}
                onChange={() => form.setReason(reason)}
              />{" "}
              {reason}
            </label>
          ))}
        </div>
        {form.reason === "Lý do khác" && (
          <textarea
            className="textarea"
            placeholder="Nhập lý do của bạn"
            maxLength={300}
            value={form.otherReason}
            onChange={(event) => form.setOtherReason(event.target.value)}
          />
        )}
        {form.needsRefund && (
          <>
            <InfoMessage>
              Đơn đã được thanh toán. Vui lòng nhập tài khoản để cửa hàng hoàn tiền trong 1–3 ngày làm việc.
            </InfoMessage>
            <RefundAccountFields value={form.account} onChange={form.setAccount} />
          </>
        )}
        {form.error && <ErrorMessage>{form.error}</ErrorMessage>}
      </div>
    </Modal>
  );
}
