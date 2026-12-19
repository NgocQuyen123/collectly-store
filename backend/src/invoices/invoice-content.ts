/** Nội dung hóa đơn chụp từ đơn hàng — hàm thuần, không phụ thuộc Nest. */

export type InvoiceSeller = {
  name: string;
  taxCode: string;
  address: string;
  phone: string;
  email: string;
  bankAccount: string;
  /** Thuế suất GTGT (%); null/không có = hóa đơn không ghi VAT. */
  vatRate?: number | null;
};

/** Tách thuế GTGT từ tổng tiền đã gồm thuế (giá bán lẻ niêm yết đã gồm VAT). */
export type InvoiceVat = { rate: number; beforeTax: number; amount: number };

export function vatBreakdown(
  total: number,
  rate: number | null | undefined,
): InvoiceVat | undefined {
  if (typeof rate !== 'number' || rate < 0) return undefined;
  const beforeTax = Math.round((total * 100) / (100 + rate));
  return { rate, beforeTax, amount: total - beforeTax };
}

export type InvoiceContent = {
  orderCode: string;
  paymentMethod: 'bank' | 'cod';
  paidAt?: Date;
  seller: InvoiceSeller;
  buyer: { name: string; phone: string; address: string; email: string };
  items: {
    sku: string;
    name: string;
    color?: string;
    storage?: string;
    price: number;
    quantity: number;
  }[];
  subtotal: number;
  discount: number;
  couponCode?: string;
  shippingFee: number;
  totalPrice: number;
  /** Có khi người bán chọn thuế suất GTGT trong "Thông tin người bán". */
  vat?: InvoiceVat;
};

export type InvoiceOrder = {
  _id: { toString(): string };
  code?: string;
  paymentMethod: 'bank' | 'cod';
  paymentStatus: string;
  status: string;
  paidAt?: Date;
  shippingAddress: {
    receiver: string;
    phone: string;
    detail: string;
    wardName?: string;
    provinceName?: string;
  };
  items: InvoiceContent['items'];
  subtotal?: number;
  discount?: number;
  couponCode?: string;
  shippingFee?: number;
  totalPrice: number;
};

/** Chỉ xuất hóa đơn khi đã thu đủ tiền và đơn không bị huỷ. */
export const isInvoiceable = (order: {
  paymentStatus: string;
  status: string;
}) => order.paymentStatus === 'paid' && order.status !== 'cancelled';

export function buildInvoiceContent(
  order: InvoiceOrder,
  seller: InvoiceSeller,
  buyerEmail: string,
): InvoiceContent {
  const address = order.shippingAddress;
  const vat = vatBreakdown(order.totalPrice, seller.vatRate);
  const items = order.items.map((item) => ({
    sku: item.sku,
    name: item.name,
    color: item.color,
    storage: item.storage,
    price: item.price,
    quantity: item.quantity,
  }));
  return {
    orderCode: order.code ?? order._id.toString().slice(-6).toUpperCase(),
    paymentMethod: order.paymentMethod,
    paidAt: order.paidAt,
    seller,
    buyer: {
      name: address.receiver,
      phone: address.phone,
      address: [address.detail, address.wardName, address.provinceName]
        .filter(Boolean)
        .join(', '),
      email: buyerEmail,
    },
    items,
    subtotal:
      order.subtotal ??
      items.reduce((sum, item) => sum + item.price * item.quantity, 0),
    discount: order.discount ?? 0,
    couponCode: order.couponCode,
    shippingFee: order.shippingFee ?? 0,
    totalPrice: order.totalPrice,
    ...(vat ? { vat } : {}),
  };
}

export const formatInvoiceNumber = (value: number) =>
  String(value).padStart(7, '0');
