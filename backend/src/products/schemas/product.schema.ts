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

  @Prop({ type: Object })
  options?: Record<string, unknown>;

  @Prop({ type: VariantColorSchema, required: true })
  color: VariantColor;
}
export const ProductVariantSchema =
  SchemaFactory.createForClass(ProductVariant);

export type ProductDocument = HydratedDocument<Product>;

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

  @Prop({ trim: true })
  description?: string;

  @Prop({ default: true })
  isActive: boolean;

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
