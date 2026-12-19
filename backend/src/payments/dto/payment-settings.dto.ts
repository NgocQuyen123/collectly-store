import {
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
} from 'class-validator';

export class UpdatePaymentSettingsDto {
  /** Mã ngân hàng theo SePay, ví dụ TPBank, MBBank, Vietcombank. */
  @IsString()
  @IsNotEmpty({ message: 'Vui lòng nhập ngân hàng' })
  @MaxLength(50)
  bankName: string;

  @IsString()
  @Matches(/^[0-9A-Za-z]{4,30}$/, {
    message: 'Số tài khoản gồm 4–30 ký tự chữ hoặc số, không có khoảng trắng',
  })
  bankAccount: string;

  /** Bỏ trống = giữ khoá đang dùng. */
  @IsOptional()
  @IsString()
  @MaxLength(200)
  webhookSecret?: string;
}
