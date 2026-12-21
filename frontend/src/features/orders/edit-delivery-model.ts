import { PHONE_PATTERN } from "@/features/users/types";
import { money } from "@/lib/format";
import type { CustomerEditInput, CustomerEditSummary, CustomerOrderDetail } from "./types";

/** Bản nháp sửa thông tin nhận hàng (mã tỉnh/phường = 0 khi chưa chọn). */
export type DeliveryDraft = {
  receiver: string;
  phone: string;
  detail: string;
  provinceId: number;
  provinceName: string;
  districtId?: number;
  wardId: number;
  wardName: string;
  note: string;
};

export type DeliveryErrors = Partial<Record<keyof DeliveryDraft, string>>;

export const PICKUP_DETAIL = "Nhận tại cửa hàng";

export const isPickupOrder = (order: Pick<CustomerOrderDetail, "deliveryMethod">) => order.deliveryMethod === "pickup";

export function deliveryDraftFrom(order: CustomerOrderDetail): DeliveryDraft {
  const address = order.shippingAddress;
  return {
    receiver: address.receiver ?? "",
    phone: address.phone ?? "",
    detail: address.detail ?? "",
    provinceId: address.provinceId ?? 0,
    provinceName: address.provinceName ?? "",
    districtId: address.districtId,
    wardId: address.wardId ?? 0,
    wardName: address.wardName ?? "",
    note: order.note ?? "",
  };
}

/** Đơn nhận tại cửa hàng chỉ cần người nhận + SĐT. */
export function validateDelivery(draft: DeliveryDraft, pickup: boolean): DeliveryErrors {
  const errors: DeliveryErrors = {};
  if (!draft.receiver.trim()) errors.receiver = "Vui lòng nhập tên người nhận.";
  if (!PHONE_PATTERN.test(draft.phone.trim())) errors.phone = "Số điện thoại không hợp lệ.";
  if (pickup) return errors;
  if (!draft.provinceId) errors.provinceId = "Vui lòng chọn Tỉnh/Thành phố.";
  if (!draft.wardId) errors.wardId = "Vui lòng chọn Phường/Xã.";
  if (!draft.detail.trim()) errors.detail = "Vui lòng nhập số nhà, tên đường.";
  return errors;
}

/** Chỉ gửi phần đã đổi; không đổi gì → null. */
export function deliveryEditInput(order: CustomerOrderDetail, draft: DeliveryDraft): CustomerEditInput | null {
  const pickup = isPickupOrder(order);
  const before = deliveryDraftFrom(order);
  const receiver = draft.receiver.trim();
  const phone = draft.phone.trim();
  const detail = draft.detail.trim();
  const contactChanged = receiver !== before.receiver || phone !== before.phone;
  const placeChanged =
    !pickup && (detail !== before.detail || draft.provinceId !== before.provinceId || draft.wardId !== before.wardId);

  const input: CustomerEditInput = {};
  if (contactChanged || placeChanged) {
    input.shippingAddress = pickup
      ? { receiver, phone, detail: PICKUP_DETAIL }
      : {
          receiver,
          phone,
          detail,
          provinceId: draft.provinceId,
          provinceName: draft.provinceName,
          districtId: draft.districtId,
          wardId: draft.wardId,
          wardName: draft.wardName,
        };
  }
  const note = draft.note.trim();
  if (note !== before.note.trim()) input.note = note;
  return Object.keys(input).length ? input : null;
}

/** Câu thông báo sau khi lưu: đã đổi gì, tổng mới, hoàn tiền, vận đơn. */
export function editResultText(summary: CustomerEditSummary) {
  return [
    `Đã cập nhật ${summary.changes.join(", ")}.`,
    summary.total !== summary.oldTotal ? `Tổng tiền mới: ${money.format(summary.total)}.` : "",
    summary.refund > 0 ? `Cửa hàng sẽ hoàn lại ${money.format(summary.refund)} cho bạn.` : "",
    summary.cancelWaybill ? "Vận đơn cũ đã được huỷ, cửa hàng sẽ tạo vận đơn mới theo thông tin mới." : "",
  ]
    .filter(Boolean)
    .join(" ");
}
