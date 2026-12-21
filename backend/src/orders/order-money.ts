/** Số tiền khách đã thực trả cho đơn (VND): chuyển khoản = số đã nhận; COD = tổng đơn khi đã thu tiền. */
export function paidAmount(order: {
  paymentMethod: 'cod' | 'bank';
  paymentStatus: string;
  totalPrice: number;
  receivedAmount?: number;
}) {
  if (order.paymentMethod === 'bank')
    return Math.max(
      order.receivedAmount ?? 0,
      order.paymentStatus === 'paid' ? order.totalPrice : 0,
    );
  return order.paymentStatus === 'paid' ? order.totalPrice : 0;
}

/** Còn được hoàn bao nhiêu (không âm). */
export function refundableAmount(paid: number, alreadyRefunded: number) {
  return Math.max(0, paid - alreadyRefunded);
}
