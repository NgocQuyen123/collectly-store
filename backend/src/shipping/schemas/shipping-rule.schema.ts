import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

export type ShippingRuleDocument = HydratedDocument<ShippingRule>;

@Schema({ _id: false })
export class ShippingRuleArea {
  @Prop({ required: true }) provinceId: number;
  @Prop({ trim: true }) provinceName?: string;
  /** Trống = cả tỉnh/thành; có giá trị = chỉ các phường/xã này. */
  @Prop({ type: [Number], default: [] }) wardIds: number[];
  @Prop({ type: [String], default: [] }) wardNames: string[];
}
const ShippingRuleAreaSchema = SchemaFactory.createForClass(ShippingRuleArea);

/** Quy tắc miễn phí vận chuyển theo khu vực (UC30). */
@Schema({ timestamps: true, collection: 'shipping_rules', versionKey: false })
export class ShippingRule {
  @Prop({ required: true, trim: true }) name: string;
  @Prop({ type: [ShippingRuleAreaSchema], required: true })
  areas: ShippingRuleArea[];
  @Prop({ default: 0, min: 0 }) minOrderValue: number;
  @Prop({ min: 0 }) maxDiscount?: number;
  @Prop() startsAt?: Date;
  @Prop() endsAt?: Date;
  @Prop({ default: false, index: true }) isActive: boolean;
}
export const ShippingRuleSchema = SchemaFactory.createForClass(ShippingRule);
