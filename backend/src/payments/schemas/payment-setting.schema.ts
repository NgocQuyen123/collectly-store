import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

export type PaymentSettingDocument = HydratedDocument<PaymentSetting>;

/** Cấu hình SePay; chỉ có một document (`key: 'default'`). Khoá webhook được mã hoá. */
@Schema({ timestamps: true, collection: 'payment_settings', versionKey: false })
export class PaymentSetting {
  @Prop({ required: true, unique: true, default: 'default' }) key: string;
  @Prop({ trim: true }) bankName?: string;
  @Prop({ trim: true }) bankAccount?: string;
  @Prop() webhookSecretEncrypted?: string;
  @Prop() webhookSecretHint?: string;
}

export const PaymentSettingSchema =
  SchemaFactory.createForClass(PaymentSetting);
