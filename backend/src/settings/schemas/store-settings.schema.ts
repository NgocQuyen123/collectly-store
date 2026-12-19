import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

export type StoreSettingsDocument = HydratedDocument<StoreSettingsRecord>;

/** Cài đặt vận hành chung của cửa hàng; chỉ có một document (`key: 'default'`). Trường trống → dùng mặc định / .env. */
@Schema({ timestamps: true, collection: 'store_settings', versionKey: false })
export class StoreSettingsRecord {
  @Prop({ required: true, unique: true, default: 'default' }) key: string;
  /** Tồn kho ≤ ngưỡng này thì coi là "sắp hết". */
  @Prop({ min: 0 }) lowStockThreshold?: number;
  /** Gửi thông báo cho nhân viên khi một phiên bản vừa xuống dưới ngưỡng. */
  @Prop() lowStockAlert?: boolean;
  /** Thời gian giữ đơn chuyển khoản chờ thanh toán (phút). */
  @Prop({ min: 1 }) orderExpireMinutes?: number;
  /** Bắt buộc nhập mã gửi qua email khi admin/nhân viên đăng nhập. */
  @Prop() staffTwoFactor?: boolean;
  @Prop() updatedBy?: string;
}

export const StoreSettingsSchema =
  SchemaFactory.createForClass(StoreSettingsRecord);
