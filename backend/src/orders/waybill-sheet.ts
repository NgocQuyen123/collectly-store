/** File Excel vận đơn để import hàng loạt lên ViettelPost — hàm thuần, không phụ thuộc Nest. */

export const WAYBILL_SHEET_HEADERS = [
  'STT',
  'Mã đơn hàng',
  'Tên người nhận',
  'Số điện thoại người nhận',
  'Địa chỉ người nhận (số nhà, đường)',
  'Phường/Xã',
  'Tỉnh/Thành phố',
  'Tên hàng hóa',
  'Số lượng',
  'Khối lượng (gram)',
  'Dài (cm)',
  'Rộng (cm)',
  'Cao (cm)',
  'Giá trị hàng hóa (VNĐ)',
  'Tiền thu hộ COD (VNĐ)',
  'Mã dịch vụ',
  'Người trả cước',
  'Ghi chú',
] as const;

export const WAYBILL_PAYER_LABELS: Record<number, string> = {
  1: 'Người gửi trả cước',
  2: 'Người nhận trả cước',
  3: 'Người gửi trả, thu COD',
  4: 'Người nhận trả, thu COD',
};

export type WaybillSheetOrder = {
  code?: string;
  shippingAddress: {
    receiver: string;
    phone: string;
    detail: string;
    wardName?: string;
    provinceName?: string;
  };
  items: { name: string; quantity: number }[];
  subtotal?: number;
  totalPrice: number;
  paymentMethod: string;
  codAmount?: number;
  shipment?: {
    weight?: number;
    length?: number;
    width?: number;
    height?: number;
    serviceCode?: string;
    payer?: number;
    note?: string;
  };
};

const MAX_NAME = 250;

/** "iPhone 15 Plus x1, Ốp lưng x2" — ViettelPost chỉ nhận một ô tên hàng cho cả gói. */
export function waybillProductName(items: WaybillSheetOrder['items']) {
  return items
    .map((item) => `${item.name} x${item.quantity}`)
    .join(', ')
    .slice(0, MAX_NAME);
}

/** Một dòng file Excel (đúng thứ tự `WAYBILL_SHEET_HEADERS`). */
export function waybillSheetRow(order: WaybillSheetOrder, index: number) {
  const shipment = order.shipment ?? {};
  const address = order.shippingAddress;
  return [
    index + 1,
    order.code ?? '',
    address.receiver,
    address.phone,
    address.detail,
    address.wardName ?? '',
    address.provinceName ?? '',
    waybillProductName(order.items),
    order.items.reduce((sum, item) => sum + item.quantity, 0),
    shipment.weight ?? 0,
    shipment.length ?? 0,
    shipment.width ?? 0,
    shipment.height ?? 0,
    order.subtotal ?? order.totalPrice,
    order.codAmount ?? (order.paymentMethod === 'cod' ? order.totalPrice : 0),
    shipment.serviceCode ?? '',
    WAYBILL_PAYER_LABELS[shipment.payer ?? 1] ?? WAYBILL_PAYER_LABELS[1],
    shipment.note ?? '',
  ];
}
