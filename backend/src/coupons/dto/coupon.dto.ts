import { Type } from 'class-transformer';
import {
  IsBoolean,
  IsDate,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
  Min,
  ValidateIf,
} from 'class-validator';

export class CouponDto {
  @Matches(/^[A-Za-z0-9_-]{3,30}$/, {
    message: 'Mã chỉ gồm 3–30 ký tự chữ, số, - hoặc _',
  })
  code: string;
  @IsOptional() @IsString() @MaxLength(300) description?: string;
  @IsIn(['percent', 'fixed']) type: 'percent' | 'fixed';
  @IsInt() @Min(1) value: number;
  @ValidateIf((_o, v) => v !== undefined && v !== null)
  @IsInt()
  @Min(0)
  maxDiscount?: number | null;
  @IsOptional() @IsInt() @Min(0) minOrderValue?: number;
  @ValidateIf((_o, v) => v !== undefined && v !== null)
  @Type(() => Date)
  @IsDate()
  startsAt?: Date | null;
  @ValidateIf((_o, v) => v !== undefined && v !== null)
  @Type(() => Date)
  @IsDate()
  endsAt?: Date | null;
  @ValidateIf((_o, v) => v !== undefined && v !== null)
  @IsInt()
  @Min(1)
  totalLimit?: number | null;
  @IsOptional() @IsInt() @Min(1) perUserLimit?: number;
  @IsOptional() @IsBoolean() isActive?: boolean;
}

export class ApplyCouponDto {
  @IsString() @MaxLength(30) code: string;
}

export class CouponStatusDto {
  @IsBoolean() isActive: boolean;
}
