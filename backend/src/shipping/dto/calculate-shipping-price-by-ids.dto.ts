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

export class CalculateShippingPriceByIdsDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: 'senderProvince phải là số nguyên dương' })
  @Min(1, { message: 'senderProvince phải lớn hơn 0' })
  senderProvince?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: 'senderDistrict phải là số nguyên dương' })
  @Min(1, { message: 'senderDistrict phải lớn hơn 0' })
  senderDistrict?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: 'senderWard phải là số nguyên dương' })
  @Min(1, { message: 'senderWard phải lớn hơn 0' })
  senderWard?: number;

  @Type(() => Number)
  @IsInt({ message: 'receiverProvince phải là số nguyên dương' })
  @Min(1, { message: 'receiverProvince phải lớn hơn 0' })
  receiverProvince: number;

  @Type(() => Number)
  @IsInt({ message: 'receiverDistrict phải là số nguyên dương' })
  @Min(1, { message: 'receiverDistrict phải lớn hơn 0' })
  receiverDistrict: number;

  @Type(() => Number)
  @IsInt({ message: 'receiverWard phải là số nguyên dương' })
  @Min(1, { message: 'receiverWard phải lớn hơn 0' })
  receiverWard: number;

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
    message: 'nationalType chỉ chấp nhận 0 (quốc tế) hoặc 1 (trong nước)',
  })
  nationalType?: 0 | 1;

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

  @IsString()
  @IsNotEmpty({ message: 'Vui lòng nhập mã dịch vụ chính (orderService)' })
  @MaxLength(50)
  orderService: string;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  orderServiceAdd?: string;
}
