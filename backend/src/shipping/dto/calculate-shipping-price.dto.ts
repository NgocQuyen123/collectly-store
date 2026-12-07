import { Type } from 'class-transformer';
import {
  IsIn,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
  Min,
} from 'class-validator';

export class CalculateShippingPriceDto {
  @IsOptional()
  @IsString()
  @IsNotEmpty({ message: 'Địa chỉ người gửi không được để trống' })
  @MaxLength(500)
  senderAddress?: string;

  @IsString()
  @IsNotEmpty({ message: 'Vui lòng nhập địa chỉ người nhận' })
  @MaxLength(500)
  receiverAddress: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  receiverProvince?: number;

  @IsOptional()
  @IsIn(['TH', 'HH'], { message: 'productType chỉ chấp nhận TH hoặc HH' })
  productType?: 'TH' | 'HH';

  @Type(() => Number)
  @IsInt({ message: 'productWeight phải là số nguyên (gram)' })
  @Min(1, { message: 'productWeight phải lớn hơn 0' })
  productWeight: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  productPrice?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  moneyCollection?: number;

  @IsOptional()
  @Type(() => Number)
  @IsIn([0, 1], {
    message: 'type chỉ chấp nhận 0 (quốc tế) hoặc 1 (trong nước)',
  })
  type?: 0 | 1;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  productLength?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  productWidth?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  productHeight?: number;
}
