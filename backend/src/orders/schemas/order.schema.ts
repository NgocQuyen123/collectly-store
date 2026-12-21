import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Schema as MongooseSchema, Types } from 'mongoose';
import {
  ORDER_STATUSES,
  PAYMENT_STATUSES,
  type OrderStatus,
  type PaymentStatus,
} from '../order-status';

export type OrderDocument = HydratedDocument<Order>;

/** Kênh bán: web = khách tự đặt; còn lại = nhân viên tạo tay. */
export const ORDER_CHANNELS = [
  'web',
  'phone',
  'zalo',
  'facebook',
  'store',
  'other',
] as const;
export type OrderChannel = (typeof ORDER_CHANNELS)[number];
export const DELIVERY_METHODS = ['shipping', 'pickup'] as const;
export type DeliveryMethod = (typeof DELIVERY_METHODS)[number];

@Schema({ _id: false })
export class OrderItem {
  @Prop({ type: MongooseSchema.Types.ObjectId, required: true })
  productId: Types.ObjectId;

  @Prop({ required: true }) sku: string;
  @Prop({ required: true }) name: string;
  @Prop({ required: true, min: 0 }) price: number;
  @Prop({ required: true, min: 1 }) quantity: number;
  /** Khối lượng 1 sản phẩm (gram) lúc đặt, dùng khi tạo vận đơn. */
  @Prop({ min: 0 }) weight?: number;
  @Prop() color?: string;
  @Prop() storage?: string;
  @Prop() image?: string;
  /** Giá vốn 1 sản phẩm lúc bán (chụp từ kho) để tính lãi gộp; chỉ admin/báo cáo thấy, ẩn khỏi API của khách. */
  @Prop({ min: 0 }) costPrice?: number;
}

const OrderItemSchema = SchemaFactory.createForClass(OrderItem);

@Schema({ _id: false })
export class OrderShippingAddress {
  @Prop({ required: true }) receiver: string;
  @Prop({ required: true }) phone: string;
  @Prop({ required: true }) detail: string;
  @Prop() provinceId?: number;
  @Prop() provinceName?: string;
  @Prop() districtId?: number;
  @Prop() wardId?: number;
  @Prop() wardName?: string;
}

const OrderShippingAddressSchema =
  SchemaFactory.createForClass(OrderShippingAddress);

@Schema({ _id: false })
export class OrderShippingInfo {
  @Prop({ default: 'viettelpost' }) provider: string;
  @Prop() serviceCode?: string;
  @Prop() serviceName?: string;
  @Prop() orderServiceAdd?: string;
  @Prop() estimatedTime?: string;
  @Prop({ min: 0 }) productWeight?: number;
  @Prop() provinceId?: number;
  @Prop() districtId?: number;
  @Prop() wardId?: number;
  @Prop({ min: 0 }) moneyCollectionFee?: number;
  @Prop({ min: 0 }) moneyVat?: number;
  @Prop({ min: 0 }) kpiHt?: number;
}

const OrderShippingInfoSchema = SchemaFactory.createForClass(OrderShippingInfo);

@Schema({ _id: false })
export class ShipmentEvent {
  @Prop({ required: true }) statusCode: number;
  @Prop() statusName?: string;
  @Prop() note?: string;
  @Prop({ required: true }) at: Date;
  @Prop({ enum: ['viettelpost', 'manual'], default: 'viettelpost' })
  source: string;
}

const ShipmentEventSchema = SchemaFactory.createForClass(ShipmentEvent);

/** Vận đơn ViettelPost của đơn (UC28, UC29). */
@Schema({ _id: false })
export class OrderShipment {
  @Prop() trackingCode?: string;
  @Prop({ min: 0 }) fee?: number;
  @Prop() serviceCode?: string;
  @Prop() weight?: number;
  @Prop() statusCode?: number;
  @Prop() statusName?: string;
  @Prop({ type: [ShipmentEventSchema], default: [] }) events: ShipmentEvent[];
  @Prop() expectedHours?: number;
  @Prop() createdAt?: Date;
  @Prop() codCollected?: boolean;
  @Prop() cancelledTrackingCodes?: string[];
  /** Vận đơn tạo qua file Excel: `pending` = đang chờ xuất file, `exported` = đã import lên ViettelPost. Không có = tạo qua API cũ. */
  @Prop({ enum: ['pending', 'exported'] }) exportStatus?:
    'pending' | 'exported';
  @Prop() exportQueuedAt?: Date;
  @Prop() exportedAt?: Date;
  /** Thông số gói hàng + dịch vụ khai lúc tạo vận đơn (để ghi vào file Excel). */
  @Prop() length?: number;
  @Prop() width?: number;
  @Prop() height?: number;
  @Prop() payer?: number;
  @Prop() note?: string;
}

const OrderShipmentSchema = SchemaFactory.createForClass(OrderShipment);

@Schema({ _id: false })
export class OrderStatusEntry {
  @Prop({ required: true }) status: string;
  @Prop({ required: true }) at: Date;
  @Prop() note?: string;
  @Prop() by?: string;
}

const OrderStatusEntrySchema = SchemaFactory.createForClass(OrderStatusEntry);

/** Tiền thu hộ ViettelPost đã chuyển về cửa hàng cho đơn COD. */
@Schema({ _id: false })
export class CodRemittance {
  @Prop({ required: true, min: 0 }) amount: number;
  @Prop({ required: true }) remittedAt: Date;
  /** Mã bảng kê / giao dịch chuyển tiền. */
  @Prop() reference?: string;
  @Prop() recordedBy?: string;
}

const CodRemittanceSchema = SchemaFactory.createForClass(CodRemittance);

@Schema({ timestamps: true, collection: 'orders', versionKey: false })
export class Order {
  @Prop({ type: MongooseSchema.Types.ObjectId, required: true, index: true })
  userId: Types.ObjectId;

  @Prop({ type: [OrderItemSchema], required: true })
  items: OrderItem[];

  @Prop({ type: OrderShippingAddressSchema, required: true })
  shippingAddress: OrderShippingAddress;

  @Prop({ min: 0 }) subtotal?: number;
  /** Giảm giá từ mã khuyến mãi. */
  @Prop({ min: 0, default: 0 }) discount: number;
  @Prop() couponCode?: string;
  /** Phí ship khách trả (sau miễn phí vận chuyển). */
  @Prop({ min: 0, default: 0 }) shippingFee?: number;
  @Prop({ min: 0, default: 0 }) shippingFeeOriginal?: number;
  @Prop({ min: 0, default: 0 }) shippingDiscount?: number;
  @Prop() shippingRuleId?: string;
  @Prop() shippingRuleName?: string;
  @Prop({ enum: ['viettelpost', 'fallback', 'none'], default: 'none' })
  shippingFeeSource?: string;
  @Prop({ min: 0 }) totalWeight?: number;
  /** Đơn tạo trước khi có trừ kho tự động = false → huỷ/hoàn không cộng lại tồn kho. */
  @Prop({ default: true }) stockReserved: boolean;
  @Prop({ min: 0, default: 0 }) codAmount?: number;
  @Prop({ type: CodRemittanceSchema }) codRemittance?: CodRemittance;
  @Prop({ type: OrderShippingInfoSchema }) shipping?: OrderShippingInfo;
  @Prop({ type: OrderShipmentSchema }) shipment?: OrderShipment;

  @Prop({ required: true, min: 0 }) totalPrice: number;

  @Prop({ enum: ORDER_STATUSES, default: 'pending', index: true })
  status: OrderStatus;

  @Prop({ type: [OrderStatusEntrySchema], default: [] })
  statusHistory: OrderStatusEntry[];

  @Prop({ enum: ['cod', 'bank'], default: 'bank' })
  paymentMethod: 'cod' | 'bank';

  @Prop({ enum: PAYMENT_STATUSES, default: 'pending', index: true })
  paymentStatus: PaymentStatus;

  @Prop({ unique: true, sparse: true, index: true }) code?: string;
  @Prop({ trim: true, maxlength: 500 }) note?: string;

  @Prop({ trim: true }) source?: string;
  @Prop({ enum: ORDER_CHANNELS, default: 'web', index: true })
  channel: OrderChannel;
  /** `pickup` = khách nhận tại cửa hàng (không phí ship, không tạo vận đơn). */
  @Prop({ enum: DELIVERY_METHODS, default: 'shipping' })
  deliveryMethod: DeliveryMethod;
  /** Nhân viên tạo đơn (đơn tạo tay). */
  @Prop() createdBy?: string;
  @Prop({ type: MongooseSchema.Types.Mixed }) metadata?: Record<
    string,
    unknown
  >;
  @Prop() expiresAt?: Date;
  @Prop() paidAt?: Date;
  @Prop() confirmedAt?: Date;
  @Prop() deliveredAt?: Date;
  @Prop() cancelledAt?: Date;
  @Prop() cancelReason?: string;
  @Prop({ enum: ['customer', 'admin', 'system'] }) cancelledBy?: string;
  @Prop() sepayTransactionId?: string;
  @Prop() referenceCode?: string;
  /** Tổng tiền chuyển khoản đã nhận (cộng dồn nhiều lần chuyển). */
  @Prop({ min: 0, default: 0 }) receivedAmount?: number;
  @Prop({ default: false }) manualReview: boolean;
  @Prop() manualReviewReason?: string;

  createdAt?: Date;
  updatedAt?: Date;
}

export const OrderSchema = SchemaFactory.createForClass(Order);
OrderSchema.index({ userId: 1, createdAt: -1 });
OrderSchema.index({ status: 1, createdAt: -1 });
OrderSchema.index({ 'shipment.trackingCode': 1 }, { sparse: true });
OrderSchema.index({ 'items.productId': 1, status: 1 });
