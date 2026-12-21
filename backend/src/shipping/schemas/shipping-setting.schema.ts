import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

export type ShippingSettingDocument = HydratedDocument<ShippingSetting>;

@Schema({ _id: false })
export class ShippingSender {
  @Prop({ trim: true }) name?: string;
  @Prop({ trim: true }) phone?: string;
  @Prop({ trim: true }) address?: string;
  @Prop() provinceId?: number;
  @Prop({ trim: true }) provinceName?: string;
  @Prop() districtId?: number;
  @Prop() wardId?: number;
  /** Kho lấy hàng trên ViettelPost. */
  @Prop() groupAddressId?: number;
  @Prop() cusId?: number;
}
const ShippingSenderSchema = SchemaFactory.createForClass(ShippingSender);

@Schema({ _id: false })
export class FallbackFeeTable {
  @Prop({ default: 22_000 }) intraProvince: number;
  @Prop({ default: 30_000 }) intraRegion: number;
  @Prop({ default: 38_000 }) interRegion: number;
  @Prop({ default: 5_000 }) extraPer500g: number;
}
const FallbackFeeTableSchema = SchemaFactory.createForClass(FallbackFeeTable);

/** Cấu hình vận chuyển ViettelPost (UC29), một document duy nhất `key = 'default'`. */
@Schema({
  timestamps: true,
  collection: 'shipping_settings',
  versionKey: false,
})
export class ShippingSetting {
  @Prop({ required: true, unique: true, default: 'default' }) key: string;
  /** Token API ViettelPost đã mã hoá AES-GCM. */
  @Prop() tokenEncrypted?: string;
  @Prop() tokenHint?: string;
  @Prop({ type: ShippingSenderSchema, default: {} }) sender: ShippingSender;
  @Prop({ default: 'VCN' }) defaultServiceCode: string;
  /** ORDER_PAYMENT của ViettelPost. */
  @Prop({ default: 1 }) payer: number;
  /** Khối lượng mặc định (gram) cho sản phẩm thiếu thông tin. */
  @Prop({ default: 500 }) defaultWeight: number;
  @Prop({ type: FallbackFeeTableSchema, default: {} })
  fallbackFees: FallbackFeeTable;
}
export const ShippingSettingSchema =
  SchemaFactory.createForClass(ShippingSetting);
