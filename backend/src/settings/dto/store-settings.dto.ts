import { IsBoolean, IsInt, Max, Min } from 'class-validator';

export class UpdateStoreSettingsDto {
  @IsInt({ message: 'Ngưỡng sắp hết hàng phải là số nguyên' })
  @Min(0, { message: 'Ngưỡng sắp hết hàng không được âm' })
  @Max(1000, { message: 'Ngưỡng sắp hết hàng tối đa 1000' })
  lowStockThreshold: number;

  @IsBoolean() lowStockAlert: boolean;

  @IsInt({ message: 'Thời gian giữ đơn phải là số nguyên (phút)' })
  @Min(5, { message: 'Thời gian giữ đơn tối thiểu 5 phút' })
  @Max(1440, { message: 'Thời gian giữ đơn tối đa 1440 phút (1 ngày)' })
  orderExpireMinutes: number;

  @IsBoolean() staffTwoFactor: boolean;
}
