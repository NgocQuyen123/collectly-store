import { Type } from 'class-transformer';
import {
  ArrayMinSize,
  IsArray,
  IsBoolean,
  IsDate,
  IsIn,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
  Min,
  ValidateIf,
  ValidateNested,
} from 'class-validator';

export class SenderDto {
  @IsOptional() @IsString() @MaxLength(120) name?: string;
  @IsOptional() @IsString() @MaxLength(30) phone?: string;
  @IsOptional() @IsString() @MaxLength(300) address?: string;
  @IsOptional() @IsInt() @Min(1) provinceId?: number;
  @IsOptional() @IsString() @MaxLength(120) provinceName?: string;
  @IsOptional() @IsInt() @Min(1) districtId?: number;
  @IsOptional() @IsInt() @Min(1) wardId?: number;
  @IsOptional() @IsInt() @Min(0) groupAddressId?: number;
  @IsOptional() @IsInt() @Min(0) cusId?: number;
}

export class FallbackFeesDto {
  @IsInt() @Min(0) intraProvince: number;
  @IsInt() @Min(0) intraRegion: number;
  @IsInt() @Min(0) interRegion: number;
  @IsInt() @Min(0) extraPer500g: number;
}

/** Cấu hình ViettelPost (UC29). `token` trống = giữ token đang lưu. */
export class UpdateShippingSettingsDto {
  @IsOptional() @IsString() @MaxLength(2000) token?: string;
  @IsOptional() @ValidateNested() @Type(() => SenderDto) sender?: SenderDto;
  @IsOptional() @IsString() @MaxLength(20) defaultServiceCode?: string;
  @IsOptional() @IsIn([1, 2, 3, 4]) payer?: number;
  @IsOptional() @IsInt() @Min(1) defaultWeight?: number;
  @IsOptional()
  @ValidateNested()
  @Type(() => FallbackFeesDto)
  fallbackFees?: FallbackFeesDto;
}

export class TestConnectionDto {
  @IsOptional() @IsString() @MaxLength(2000) token?: string;
}

export class RuleAreaDto {
  @IsInt() @Min(1) provinceId: number;
  @IsOptional() @IsString() @MaxLength(120) provinceName?: string;
  @IsOptional() @IsArray() @IsInt({ each: true }) wardIds?: number[];
  @IsOptional() @IsArray() @IsString({ each: true }) wardNames?: string[];
}

/** Quy tắc miễn phí vận chuyển (UC30). */
export class ShippingRuleDto {
  @IsString()
  @IsNotEmpty({ message: 'Vui lòng nhập tên chương trình' })
  @MaxLength(150)
  name: string;
  @IsArray()
  @ArrayMinSize(1, { message: 'Vui lòng chọn ít nhất một khu vực' })
  @ValidateNested({ each: true })
  @Type(() => RuleAreaDto)
  areas: RuleAreaDto[];
  @IsOptional() @IsInt() @Min(0) minOrderValue?: number;
  @ValidateIf((_o, v) => v !== undefined && v !== null)
  @IsInt()
  @Min(1)
  maxDiscount?: number | null;
  @ValidateIf((_o, v) => v !== undefined && v !== null)
  @Type(() => Date)
  @IsDate()
  startsAt?: Date | null;
  @ValidateIf((_o, v) => v !== undefined && v !== null)
  @Type(() => Date)
  @IsDate()
  endsAt?: Date | null;
  @IsOptional() @IsBoolean() isActive?: boolean;
}

export class RuleStatusDto {
  @IsBoolean() isActive: boolean;
}

export class FreeShippingCheckDto {
  @Type(() => Number) @IsInt() @Min(1) provinceId: number;
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) wardId?: number;
  @Type(() => Number) @IsInt() @Min(0) subtotal: number;
}
