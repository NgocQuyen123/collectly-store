import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Schema as MongooseSchema, Types } from 'mongoose';

@Schema({ _id: false })
export class VariantImage {
  @Prop({ required: true, trim: true })
  url: string;

  @Prop({ trim: true })
  alt?: string;
}
export const VariantImageSchema = SchemaFactory.createForClass(VariantImage);

@Schema({ _id: false })
export class VariantColor {
  @Prop({ required: true, trim: true })
  name: string;

  @Prop({ required: true, match: /^#[0-9a-fA-F]{6}$/, trim: true })
  hex: string;

  @Prop({
    type: [VariantImageSchema],
    required: true,
    validate: [
      (items: unknown[]) => Array.isArray(items) && items.length > 0,
      'Phải có ít nhất 1 ảnh cho mỗi màu',
    ],
  })
  images: VariantImage[];
}
export const VariantColorSchema = SchemaFactory.createForClass(VariantColor);

@Schema({ _id: false })
export class ProductVariant {
  @Prop({ required: true, trim: true })
  sku: string;

  @Prop({ required: true, min: 0 })
  price: number;

  @Prop({ required: true, min: 0 })
  stock: number;

  /** Giá gốc trước khuyến mãi; chỉ hiển thị gạch ngang khi lớn hơn `price`. */
  @Prop({ min: 0 })
  compareAtPrice?: number;

  @Prop({ type: Object })
  options?: Record<string, unknown>;

  @Prop({ type: VariantColorSchema, required: true })
  color: VariantColor;
}
export const ProductVariantSchema =
  SchemaFactory.createForClass(ProductVariant);

export type ProductDocument = HydratedDocument<Product>;

@Schema({ _id: false })
export class ProductSpec {
  @Prop({ required: true, trim: true }) name: string;
  @Prop({ required: true, trim: true }) value: string;
}
export const ProductSpecSchema = SchemaFactory.createForClass(ProductSpec);

@Schema({ timestamps: true, collection: 'products', versionKey: false })
export class Product {
  @Prop({ required: true, trim: true })
  name: string;

  @Prop({
    required: true,
    unique: true,
    lowercase: true,
    trim: true,
    index: true,
  })
  slug: string;

  @Prop({
    type: MongooseSchema.Types.ObjectId,
    ref: 'Category',
    required: true,
    index: true,
  })
  categoryId: Types.ObjectId;

  @Prop({
    type: MongooseSchema.Types.ObjectId,
    ref: 'Brand',
    index: true,
  })
  brandId?: Types.ObjectId;

  @Prop({ trim: true })
  description?: string;

  /** Ảnh bìa riêng của sản phẩm (thẻ ở trang Cửa Hàng); không dùng ảnh của biến thể thay thế. */
  @Prop({ trim: true })
  coverImage?: string;

  /** Thông số kỹ thuật hiển thị ở trang chi tiết (UC11). */
  @Prop({ type: [ProductSpecSchema], default: [] })
  specs: ProductSpec[];

  /** Khối lượng (gram) và kích thước (cm) để tính phí ViettelPost (UC23). */
  @Prop({ min: 0 }) weight?: number;
  @Prop({ min: 0 }) length?: number;
  @Prop({ min: 0 }) width?: number;
  @Prop({ min: 0 }) height?: number;

  @Prop({ default: 0, min: 0, max: 5 }) ratingAvg: number;
  @Prop({ default: 0, min: 0 }) ratingCount: number;
  @Prop({ default: 0, min: 0 }) soldCount: number;
  @Prop({ default: 0, min: 0 }) viewCount: number;

  @Prop({ default: true })
  isActive: boolean;

  /** Admin tích "Sản phẩm nổi bật" → hiện ở section "Sản phẩm nổi bật" của trang danh mục. */
  @Prop({ default: false })
  isFeatured: boolean;

  @Prop({
    type: [ProductVariantSchema],
    required: true,
    validate: [
      (items: unknown[]) => Array.isArray(items) && items.length > 0,
      'Sản phẩm cần ít nhất một phiên bản',
    ],
  })
  variants: ProductVariant[];

  createdAt?: Date;
  updatedAt?: Date;
}

export const ProductSchema = SchemaFactory.createForClass(Product);
// Tìm kiếm toàn văn trên tên và mô tả (UC09).
ProductSchema.index(
  { name: 'text', description: 'text' },
  { weights: { name: 5, description: 1 }, default_language: 'none' },
);
ProductSchema.index({ isActive: 1, createdAt: -1 });
ProductSchema.index({ isActive: 1, soldCount: -1 });
ProductSchema.index({ isActive: 1, isFeatured: 1, createdAt: -1 });
ProductSchema.index({ 'variants.price': 1 });
