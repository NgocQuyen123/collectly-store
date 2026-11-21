import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Schema as MongooseSchema, Types } from 'mongoose';

@Schema({ _id: false })
export class ProductVariant {
  @Prop({ required: true, trim: true }) sku: string;
  @Prop() color?: string;
  @Prop() storage?: string;
  @Prop({ required: true, min: 0 }) price: number;
  @Prop({ required: true, min: 0 }) stock: number;
}
const ProductVariantSchema = SchemaFactory.createForClass(ProductVariant);
export type ProductDocument = HydratedDocument<Product>;

@Schema({ timestamps: true, collection: 'products' })
export class Product {
  @Prop({ required: true, trim: true }) name: string;
  @Prop({ required: true, unique: true, lowercase: true, trim: true }) slug: string;
  @Prop({ type: Types.ObjectId, ref: 'Category', required: true, index: true }) categoryId: Types.ObjectId;
  @Prop({ default: '' }) description: string;
  @Prop({ type: [MongooseSchema.Types.Mixed], default: [] }) images: unknown[];
  @Prop({ type: Object, default: {} }) specs: Record<string, unknown>;
  @Prop({ default: true }) isActive: boolean;
  @Prop({ type: [ProductVariantSchema], required: true, validate: [(items: unknown[]) => items.length > 0, 'Sản phẩm cần ít nhất một phiên bản'] }) variants: ProductVariant[];
}

export const ProductSchema = SchemaFactory.createForClass(Product);
