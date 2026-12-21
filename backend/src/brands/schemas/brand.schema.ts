import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

export type BrandDocument = HydratedDocument<Brand>;

/** Thương hiệu sản phẩm (UC25). */
@Schema({ timestamps: true, collection: 'brands', versionKey: false })
export class Brand {
  @Prop({ required: true, trim: true }) name: string;
  @Prop({ required: true, unique: true, lowercase: true, trim: true })
  slug: string;
  @Prop({ default: '' }) logo: string;
  @Prop({ default: '', trim: true }) description: string;
}

export const BrandSchema = SchemaFactory.createForClass(Brand);
