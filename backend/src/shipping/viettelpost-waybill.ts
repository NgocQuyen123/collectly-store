/** Dựng payload tạo vận đơn ViettelPost `/v2/order/createOrder` (UC28) — hàm thuần. */

export type WaybillSender = {
  name: string;
  phone: string;
  address: string;
  provinceId: number;
  /** Đơn vị hành chính mới (tỉnh → xã) không có quận/huyện: bỏ trống thì gửi 0. */
  districtId?: number;
  wardId: number;
  groupAddressId?: number;
  cusId?: number;
};

export type WaybillInput = {
  orderCode: string;
  receiver: {
    name: string;
    phone: string;
    address: string;
    provinceId: number;
    districtId?: number;
    wardId: number;
  };
  items: { name: string; price: number; quantity: number; weight: number }[];
  weight: number;
  length?: number;
  width?: number;
  height?: number;
  serviceCode: string;
  /** Tiền thu hộ: tổng tiền nếu COD, 0 nếu đã chuyển khoản. */
  codAmount: number;
  productValue: number;
  /** ORDER_PAYMENT của ViettelPost: 1 = người gửi trả cước, 3 = người nhận trả cước + thu hộ. */
  payer: number;
  note?: string;
};

export function buildWaybillPayload(
  sender: WaybillSender,
  input: WaybillInput,
) {
  const productName = input.items
    .map((item) => `${item.name} x${item.quantity}`)
    .join(', ')
    .slice(0, 250);
  return {
    ORDER_NUMBER: input.orderCode,
    GROUPADDRESS_ID: sender.groupAddressId ?? 0,
    CUS_ID: sender.cusId ?? 0,
    SENDER_FULLNAME: sender.name,
    SENDER_ADDRESS: sender.address,
    SENDER_PHONE: sender.phone,
    SENDER_PROVINCE: sender.provinceId,
    SENDER_DISTRICT: sender.districtId ?? 0,
    SENDER_WARD: sender.wardId,
    SENDER_LATITUDE: 0,
    SENDER_LONGITUDE: 0,
    RECEIVER_FULLNAME: input.receiver.name,
    RECEIVER_ADDRESS: input.receiver.address,
    RECEIVER_PHONE: input.receiver.phone,
    RECEIVER_PROVINCE: input.receiver.provinceId,
    RECEIVER_DISTRICT: input.receiver.districtId ?? 0,
    RECEIVER_WARD: input.receiver.wardId,
    RECEIVER_LATITUDE: 0,
    RECEIVER_LONGITUDE: 0,
    PRODUCT_NAME: productName,
    PRODUCT_DESCRIPTION: productName,
    PRODUCT_QUANTITY: input.items.reduce((sum, item) => sum + item.quantity, 0),
    PRODUCT_PRICE: input.productValue,
    PRODUCT_WEIGHT: input.weight,
    PRODUCT_LENGTH: input.length ?? 0,
    PRODUCT_WIDTH: input.width ?? 0,
    PRODUCT_HEIGHT: input.height ?? 0,
    PRODUCT_TYPE: 'HH',
    ORDER_PAYMENT: input.payer,
    ORDER_SERVICE: input.serviceCode,
    ORDER_SERVICE_ADD: '',
    ORDER_VOUCHER: '',
    ORDER_NOTE: input.note ?? 'Cho xem hàng, không cho thử',
    MONEY_COLLECTION: input.codAmount,
    MONEY_TOTALFEE: 0,
    MONEY_FEECOD: 0,
    MONEY_FEEVAS: 0,
    MONEY_FEEINSURRANCE: 0,
    MONEY_FEE: 0,
    MONEY_FEEOTHER: 0,
    MONEY_TOTALVAT: 0,
    MONEY_TOTAL: 0,
    LIST_ITEM: input.items.map((item) => ({
      PRODUCT_NAME: item.name,
      PRODUCT_PRICE: item.price,
      PRODUCT_WEIGHT: item.weight,
      PRODUCT_QUANTITY: item.quantity,
    })),
  };
}

/** Trạng thái hành trình ViettelPost → giai đoạn của đơn. */
export type ShipmentStage =
  | 'picked_up'
  | 'in_transit'
  | 'delivered'
  | 'returning'
  | 'cancelled'
  | 'other';

export function shipmentStageOf(statusCode: number): ShipmentStage {
  if ([107, 201, 503].includes(statusCode)) return 'cancelled';
  if (statusCode === 501) return 'delivered';
  if ([502, 504, 505, 507, 515, 550].includes(statusCode)) return 'returning';
  if (statusCode === 105 || statusCode === 200 || statusCode === 202)
    return 'picked_up';
  if (statusCode >= 300 && statusCode < 600) return 'in_transit';
  return 'other';
}
