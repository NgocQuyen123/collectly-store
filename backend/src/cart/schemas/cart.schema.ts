import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Schema as MongooseSchema, Types } from 'mongoose';

export type CartDocument = HydratedDocument<Cart>;

@Schema({ _id: false })
export class CartItem {
  @Prop({ type: MongooseSchema.Types.ObjectId, required: true })
  productId: Types.ObjectId;
  @Prop({ required: true }) sku: string;
  @Prop({ required: true, min: 1 }) quantity: number;
  /** Giá lúc thêm vào giỏ, để phát hiện "đã đổi giá" (UC12 3a). */
  @Prop({ min: 0 }) priceAtAdd?: number;
}
const CartItemSchema = SchemaFactory.createForClass(CartItem);

/** Giỏ hàng lưu trong DB, còn nguyên sau khi đăng xuất (UC04, UC12). */
@Schema({ timestamps: true, collection: 'carts', versionKey: false })
export class Cart {
  @Prop({ type: MongooseSchema.Types.ObjectId, required: true, unique: true })
  userId: Types.ObjectId;
  @Prop({ type: [CartItemSchema], default: [] }) items: CartItem[];
  /** Mã giảm giá gắn tạm; chỉ trừ lượt khi đặt hàng thành công (UC13). */
  @Prop({ uppercase: true, trim: true }) couponCode?: string;
}
export const CartSchema = SchemaFactory.createForClass(Cart);
