import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

export type InventoryAlertStateDocument = HydratedDocument<InventoryAlertState>;

/** Lần gần nhất gửi một loại cảnh báo tồn kho (vd bản tóm tắt hằng ngày) để không gửi lặp khi khởi động lại. */
@Schema({
  timestamps: true,
  collection: 'inventory_alert_states',
  versionKey: false,
})
export class InventoryAlertState {
  @Prop({ required: true, unique: true }) key: string;
  @Prop({ required: true }) sentAt: Date;
}

export const InventoryAlertStateSchema =
  SchemaFactory.createForClass(InventoryAlertState);
