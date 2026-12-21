import type { PaymentMethod } from "@/features/orders/types";
import {
  addressComplete,
  addressError,
  addressPayload,
  itemsInput,
  optionalMoney,
  type AddressDraft,
  type DraftLine,
} from "./order-form-model";
import type { CreateManualOrderInput, DeliveryMethod, ManualChannel, ManualCustomer, ManualOrderInput } from "./types";

export type NewCustomerDraft = { name: string; phone: string; email: string };

export type ManualOrderDraft = {
  customer: ManualCustomer | null;
  newCustomer: NewCustomerDraft;
  lines: DraftLine[];
  deliveryMethod: DeliveryMethod;
  address: AddressDraft;
  paymentMethod: PaymentMethod;
  paid: boolean;
  confirm: boolean;
  /** Khách nhận hàng ngay tại quầy (chỉ với "nhận tại cửa hàng"). */
  handedOver: boolean;
  channel: ManualChannel;
  discount: string;
  shippingFee: string;
  note: string;
};

/** Dữ liệu xem trước tiền; chưa đủ thông tin (chưa có hàng / địa chỉ chưa đủ) → null. */
export function quoteInput(draft: ManualOrderDraft): ManualOrderInput | null {
  const { items } = itemsInput(draft.lines);
  if (!items) return null;
  const pickup = draft.deliveryMethod === "pickup";
  if (!pickup && !addressComplete(draft.address)) return null;
  const discount = optionalMoney(draft.discount);
  const shippingFee = optionalMoney(draft.shippingFee);
  if (discount === null || shippingFee === null) return null;
  return {
    items,
    deliveryMethod: draft.deliveryMethod,
    ...(pickup ? {} : { shippingAddress: addressPayload(draft.address) }),
    paymentMethod: draft.paymentMethod,
    ...(discount ? { discount } : {}),
    ...(!pickup && shippingFee !== undefined ? { shippingFee } : {}),
  };
}

/** Kiểm tra đủ để tạo đơn; trả về dữ liệu gửi backend hoặc lỗi đầu tiên. */
export function createInput(draft: ManualOrderDraft): { input?: CreateManualOrderInput; error?: string } {
  if (!draft.customer) {
    if (!draft.newCustomer.name.trim()) return { error: "Vui lòng chọn khách có sẵn hoặc nhập tên khách mới." };
    if (!draft.newCustomer.phone.trim()) return { error: "Vui lòng nhập SĐT của khách." };
  } else if (draft.customer.locked) {
    return { error: "Tài khoản khách đang bị khoá, hãy mở khoá trước khi tạo đơn." };
  }
  const lines = itemsInput(draft.lines);
  if (!lines.items) return { error: lines.error };
  if (draft.deliveryMethod === "shipping") {
    const error = addressError(draft.address);
    if (error) return { error };
  }
  if (optionalMoney(draft.discount) === null) return { error: "Giảm giá phải là số nguyên không âm (VND)." };
  if (optionalMoney(draft.shippingFee) === null) return { error: "Phí vận chuyển phải là số nguyên không âm (VND)." };
  if (draft.handedOver && draft.paymentMethod === "bank" && !draft.paid)
    return { error: "Đơn chuyển khoản chưa nhận tiền thì chưa giao hàng cho khách được." };
  const base = quoteInput(draft);
  if (!base) return { error: "Thông tin đơn chưa đủ." };
  const email = draft.newCustomer.email.trim();
  return {
    input: {
      ...base,
      ...(draft.customer
        ? { customerId: draft.customer._id }
        : {
            customer: {
              name: draft.newCustomer.name.trim(),
              phone: draft.newCustomer.phone.trim(),
              ...(email ? { email } : {}),
            },
          }),
      channel: draft.channel,
      paid: draft.paid,
      confirm: draft.confirm || draft.handedOver,
      ...(draft.note.trim() ? { note: draft.note.trim() } : {}),
    },
  };
}

/** Trạng thái đơn sau khi tạo (giống backend `initialManualStatus`) để báo trước cho nhân viên. */
export function expectedStatus(draft: Pick<ManualOrderDraft, "paymentMethod" | "paid" | "confirm" | "handedOver">) {
  if (draft.paymentMethod === "bank" && !draft.paid) return "Chờ thanh toán";
  if (draft.handedOver) return "Đã giao (khách nhận tại quầy)";
  return draft.confirm ? "Đã xác nhận" : "Chờ xác nhận";
}
