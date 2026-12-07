import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Schema as MongooseSchema, Types } from 'mongoose';

export type OrderDocument = HydratedDocument<Order>;

@Schema({ _id: false })
export class OrderItem {
  @Prop({ type: MongooseSchema.Types.ObjectId, required: true })
  productId: Types.ObjectId;

  @Prop({ required: true }) sku: string;
  @Prop({ required: true }) name: string;
  @Prop({ required: true, min: 0 }) price: number;
  @Prop({ required: true, min: 1 }) quantity: number;
  @Prop() color?: string;
  @Prop() storage?: string;
  @Prop() image?: string;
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

@Schema({ timestamps: true, collection: 'orders', versionKey: false })
export class Order {
  @Prop({ type: MongooseSchema.Types.ObjectId, required: true, index: true })
  userId: Types.ObjectId;

  @Prop({ type: [OrderItemSchema], required: true })
  items: OrderItem[];

  @Prop({ type: OrderShippingAddressSchema, required: true })
  shippingAddress: OrderShippingAddress;

  @Prop({ min: 0 })
  subtotal?: number;

  @Prop({ min: 0, default: 0 })
  shippingFee?: number;

  @Prop({ min: 0, default: 0 })
  codAmount?: number;

  @Prop({ type: OrderShippingInfoSchema })
  shipping?: OrderShippingInfo;

  @Prop({ required: true, min: 0 })
  totalPrice: number;

  // `status` remains the fulfillment status from the existing orders schema.
  @Prop({
    enum: ['pending', 'confirmed', 'shipping', 'delivered', 'cancelled'],
    default: 'pending',
  })
  status: string;

  @Prop({ enum: ['cod', 'bank'], default: 'bank' })
  paymentMethod: 'cod' | 'bank';

  @Prop({
    enum: ['pending', 'paid', 'expired'],
    default: 'pending',
    index: true,
  })
  paymentStatus: 'pending' | 'paid' | 'expired';

  @Prop({ unique: true, sparse: true, index: true })
  code?: string;

  @Prop({ trim: true }) source?: string;
  @Prop({ type: MongooseSchema.Types.Mixed }) metadata?: Record<
    string,
    unknown
  >;
  @Prop() expiresAt?: Date;
  @Prop() paidAt?: Date;
  @Prop() sepayTransactionId?: string;
  @Prop() referenceCode?: string;
  @Prop({ min: 0 }) receivedAmount?: number;
  @Prop({ default: false }) manualReview: boolean;
  @Prop() manualReviewReason?: string;

  createdAt?: Date;
  updatedAt?: Date;
}

export const OrderSchema = SchemaFactory.createForClass(Order);
