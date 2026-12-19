import {
  addressError,
  addressFromOrder,
  addressPayload,
  itemsInput,
  linesFromOrder,
  optionalMoney,
  type AddressDraft,
  type DraftLine,
} from "./order-form-model";
import type { AdminEditOrderInput, AdminOrderDetail, DeliveryMethod } from "./types";

/** Trạng thái còn sửa được (khớp `EDITABLE_STATUSES` ở backend): trước "Đang giao". */
export const EDITABLE_STATUSES = ["awaiting_payment", "pending", "confirmed", "awaiting_pickup"];

export const canEditOrder = (order: { status: string }) => EDITABLE_STATUSES.includes(order.status);

export type EditDraft = {
  lines: DraftLine[];
  deliveryMethod: DeliveryMethod;
  address: AddressDraft;
  discount: string;
  /** Rỗng = giữ phí cũ / tự tính lại khi đổi địa chỉ hoặc sản phẩm. */
  shippingFee: string;
  note: string;
  reason: string;
};

export function draftFromOrder(order: AdminOrderDetail): EditDraft {
  return {
    lines: linesFromOrder(order.items),
    deliveryMethod: order.deliveryMethod ?? "shipping",
    address: addressFromOrder(order.shippingAddress),
    discount: String(order.discount ?? 0),
    shippingFee: "",
    note: order.note ?? "",
    reason: "",
  };
}

const sameLines = (lines: DraftLine[], order: AdminOrderDetail) =>
  lines.length === order.items.length &&
  order.items.every((item) => lines.some((line) => line.sku === item.sku && Number(line.quantity) === item.quantity));

const sameAddress = (a: AddressDraft, b: AddressDraft) =>
  a.receiver.trim() === (b.receiver ?? "").trim() &&
  a.phone.trim() === (b.phone ?? "").trim() &&
  a.detail.trim() === (b.detail ?? "").trim() &&
  (a.provinceId ?? 0) === (b.provinceId ?? 0) &&
  (a.wardId ?? 0) === (b.wardId ?? 0);

/**
 * Chỉ gửi phần đã đổi (backend giữ nguyên phần không gửi).
 * `empty` = chưa đổi gì; `error` = dữ liệu chưa hợp lệ.
 */
export function editInput(
  draft: EditDraft,
  order: AdminOrderDetail,
): { input?: AdminEditOrderInput; error?: string; empty?: boolean } {
  const input: AdminEditOrderInput = {};
  const original = draftFromOrder(order);

  if (!sameLines(draft.lines, order)) {
    const checked = itemsInput(draft.lines);
    if (!checked.items) return { error: checked.error };
    input.items = checked.items;
  }

  const pickup = draft.deliveryMethod === "pickup";
  const deliveryChanged = draft.deliveryMethod !== original.deliveryMethod;
  if (deliveryChanged) input.deliveryMethod = draft.deliveryMethod;

  if (pickup) {
    if (!draft.address.receiver.trim() || !draft.address.phone.trim())
      return { error: "Vui lòng nhập tên và SĐT người nhận." };
    if (deliveryChanged || !sameAddress(draft.address, original.address))
      input.shippingAddress = {
        receiver: draft.address.receiver.trim(),
        phone: draft.address.phone.trim(),
        detail: "Nhận tại cửa hàng",
      };
  } else if (deliveryChanged || !sameAddress(draft.address, original.address)) {
    const error = addressError(draft.address);
    if (error) return { error };
    input.shippingAddress = addressPayload(draft.address);
  }

  const discount = optionalMoney(draft.discount);
  if (discount === null) return { error: "Giảm giá phải là số nguyên không âm (VND)." };
  if ((discount ?? 0) !== (order.discount ?? 0)) input.discount = discount ?? 0;

  if (!pickup) {
    const shippingFee = optionalMoney(draft.shippingFee);
    if (shippingFee === null) return { error: "Phí vận chuyển phải là số nguyên không âm (VND)." };
    if (shippingFee !== undefined && shippingFee !== (order.shippingFee ?? 0)) input.shippingFee = shippingFee;
  }

  if (draft.note.trim() !== (order.note ?? "").trim()) input.note = draft.note.trim();

  if (!Object.keys(input).length) return { empty: true };
  if (draft.reason.trim()) input.reason = draft.reason.trim();
  return { input };
}
