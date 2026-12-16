import { Type } from 'class-transformer';
import {
  IsBoolean,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
  Min,
} from 'class-validator';

/** Địa chỉ giao hàng trong sổ địa chỉ (UC07). Tỉnh/TP và Phường/Xã lấy theo mã ViettelPost. */
export class AddressDto {
  @IsString()
  @IsNotEmpty({ message: 'Vui lòng nhập tên người nhận' })
  @MaxLength(120)
  receiver: string;

  @Matches(/^(0|\+84)\d{9,10}$/, { message: 'Số điện thoại không hợp lệ' })
  phone: string;

  @IsString()
  @IsNotEmpty({ message: 'Vui lòng nhập địa chỉ chi tiết' })
  @MaxLength(300)
  detail: string;

  @Type(() => Number)
  @IsInt({ message: 'Vui lòng chọn Tỉnh/Thành phố' })
  @Min(1)
  provinceId: number;

  @IsString()
  @IsNotEmpty()
  @MaxLength(120)
  provinceName: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  districtId?: number;

  @Type(() => Number)
  @IsInt({ message: 'Vui lòng chọn Phường/Xã' })
  @Min(1)
  wardId: number;

  @IsString()
  @IsNotEmpty()
  @MaxLength(120)
  wardName: string;

  @IsOptional()
  @IsBoolean()
  isDefault?: boolean;
}
