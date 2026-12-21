import { ConflictException } from '@nestjs/common';
import type { OrderStatus } from './order-status';

export const CHANNEL_LABELS: Record<string, string> = {
  web: 'Website',
  phone: 'Điện thoại',
  zalo: 'Zalo',
  facebook: 'Facebook',
  store: 'Tại cửa hàng',
  other: 'Khác',
};

/** Tiền của đơn tạo tay: giảm giá không vượt tiền hàng, phí ship = ghi đè hoặc phí tự tính, nhận tại cửa hàng = 0. */
export function manualOrderTotals(input: {
  subtotal: number;
  discount?: number;
  quotedShippingFee: number;
  shippingFeeOverride?: number;
  pickup: boolean;
}) {
  const discount = Math.min(Math.max(0, input.discount ?? 0), input.subtotal);
  const shippingFee = input.pickup
    ? 0
    : (input.shippingFeeOverride ?? input.quotedShippingFee);
  const total = input.subtotal - discount + shippingFee;
  if (!Number.isSafeInteger(total))
    throw new ConflictException('Tổng tiền đơn hàng vượt giới hạn.');
  return { discount, shippingFee, total };
}

/**
 * Trạng thái ban đầu: chuyển khoản chưa nhận tiền → chờ thanh toán;
 * còn lại (COD / đã trả) → đã xác nhận nếu nhân viên chọn "xác nhận luôn", không thì chờ xác nhận.
 */
export function initialManualStatus(input: {
  paymentMethod: 'cod' | 'bank';
  paid: boolean;
  confirm: boolean;
}): OrderStatus {
  if (input.paymentMethod === 'bank' && !input.paid) return 'awaiting_payment';
  return input.confirm ? 'confirmed' : 'pending';
}
