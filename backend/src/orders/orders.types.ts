import type {
  OrderItemDto,
  OrderShippingAddressDto,
  OrderShippingOptionDto,
} from './dto/order-input.dto';
import type { OrderShippingInfo } from './schemas/order.schema';

export type PaymentMethod = 'bank' | 'cod';

/** Thông tin tiền của một đơn; module payments dựng QR từ đây. */
export type OrderPaymentSummary = {
  orderId: string;
  paymentMethod: PaymentMethod;
  code: string;
  subtotal: number;
  discount: number;
  shippingFee: number;
  codAmount: number;
  amount: number;
  expiresAt?: Date;
  shipping?: OrderShippingInfo;
};

export type CreateOrderInput = {
  items: OrderItemDto[];
  shippingAddress: OrderShippingAddressDto;
  paymentMethod: PaymentMethod;
  shipping?: OrderShippingOptionDto;
  couponCode?: string;
  note?: string;
  source?: string;
  metadata?: Record<string, unknown>;
};

export type PreparePaymentInput = {
  paymentMethod: PaymentMethod;
  source?: string;
  metadata?: Record<string, unknown>;
};
