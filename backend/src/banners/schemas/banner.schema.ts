import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

export type BannerDocument = HydratedDocument<Banner>;

/** Banner trang chủ (UC37 – nội dung khuyến mãi hiển thị trên web). */
@Schema({ timestamps: true, collection: 'banners', versionKey: false })
export class Banner {
  @Prop({ required: true, trim: true }) title: string;
  @Prop({ trim: true }) subtitle?: string;
  @Prop({ required: true }) image: string;
  @Prop() mobileImage?: string;
  @Prop({ trim: true }) link?: string;
  @Prop({ trim: true }) ctaLabel?: string;
  @Prop({ enum: ['hero', 'promo'], default: 'hero', index: true }) position:
    'hero' | 'promo';
  @Prop({ enum: ['light', 'dark'], default: 'light' }) theme: 'light' | 'dark';
  @Prop({ default: 0 }) sortOrder: number;
  @Prop({ default: true }) isActive: boolean;
  @Prop() startsAt?: Date;
  @Prop() endsAt?: Date;

  createdAt?: Date;
  updatedAt?: Date;
}

export const BannerSchema = SchemaFactory.createForClass(Banner);
