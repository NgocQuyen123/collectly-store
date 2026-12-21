import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Schema as MongooseSchema, Types } from 'mongoose';

export type StoreShelfDocument = HydratedDocument<StoreShelf>;

/**
 * Thẻ quảng bá do admin tự tạo trên kệ (vd "PHỤ KIỆN MÙA LỄ — Gì cũng tuyệt hơn khi phối hợp."):
 * ảnh phủ kín thẻ lớn, chữ ở góc trên, bấm vào mở `href`.
 */
@Schema({ _id: false, versionKey: false })
export class StoreShelfCard {
  @Prop({ trim: true }) eyebrow?: string;
  @Prop({ required: true, trim: true }) title: string;
  @Prop({ trim: true }) subtitle?: string;
  @Prop({ required: true, trim: true }) image: string;
  @Prop({ trim: true }) href?: string;
  /** `dark`: phần trên ảnh tối → chữ trắng. */
  @Prop({ enum: ['light', 'dark'], default: 'light' }) theme: 'light' | 'dark';
  /** Hiện nút tròn ↗ góc dưới phải. */
  @Prop({ default: false }) showArrow: boolean;
  /** Thẻ rộng 480px thay vì 400px. */
  @Prop({ default: false }) wide: boolean;
  /** Vị trí trên kệ tính cả sản phẩm, bắt đầu từ 0 (0 = đầu kệ). */
  @Prop({ default: 0, min: 0 }) position: number;
}

export const StoreShelfCardSchema =
  SchemaFactory.createForClass(StoreShelfCard);

/**
 * Một kệ trên trang Cửa Hàng `/cua-hang`: admin chọn sản phẩm + thẻ quảng bá.
 * (Trang danh mục không lưu kệ — xem `category-sections.ts`.)
 */
@Schema({ timestamps: true, collection: 'store_shelves', versionKey: false })
export class StoreShelf {
  /** Phần đậm của tiêu đề kệ, vd "Sản phẩm mới nhất." */
  @Prop({ required: true, trim: true }) title: string;
  /** Phần chữ xám nối sau tiêu đề, vd "Đủ lựa chọn tuyệt diệu, đủ màu." */
  @Prop({ trim: true }) subtitle?: string;
  /** Sản phẩm theo đúng thứ tự hiển thị trên kệ. */
  @Prop({ type: [MongooseSchema.Types.ObjectId], ref: 'Product', default: [] })
  productIds: Types.ObjectId[];
  /** Thẻ quảng bá chèn giữa các sản phẩm theo `position`. */
  @Prop({ type: [StoreShelfCardSchema], default: [] })
  cards: StoreShelfCard[];
  @Prop({ default: 0 }) sortOrder: number;
  @Prop({ default: true }) isActive: boolean;

  createdAt?: Date;
  updatedAt?: Date;
}

export const StoreShelfSchema = SchemaFactory.createForClass(StoreShelf);
StoreShelfSchema.index({ isActive: 1, sortOrder: 1 });
