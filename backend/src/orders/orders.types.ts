import type {
  OrderItemDto,
  OrderShippingAddressDto,
  OrderShippingOptionDto,
} from './dto/order-input.dto';
import type { OrderShippingInfo } from './schemas/order.schema';

export type PaymentMethod = 'bank' | 'cod';

/** Thông tin tiền của một đơn chờ thanh toán; module payments dựng QR từ đây. */
export type OrderPaymentSummary = {
  paymentMethod: PaymentMethod;
  code: string;
  subtotal: number;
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
  source?: string;
  metadata?: Record<string, unknown>;
};

export type PreparePaymentInput = {
  paymentMethod: PaymentMethod;
  source?: string;
  metadata?: Record<string, unknown>;
};

export type AdminOrderQuery = {
  search?: string;
  paymentStatus?: string;
  status?: string;
  page?: string;
  limit?: string;
};
