import { Type } from 'class-transformer';
import {
  IsBoolean,
  IsDate,
  IsIn,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUrl,
  Max,
  MaxLength,
  Min,
} from 'class-validator';

export class BannerDto {
  @IsString()
  @IsNotEmpty({ message: 'Vui lòng nhập tiêu đề' })
  @MaxLength(120)
  title: string;
  @IsOptional() @IsString() @MaxLength(200) subtitle?: string;
  @IsUrl(
    { protocols: ['https', 'http'], require_tld: false },
    { message: 'Vui lòng tải ảnh banner' },
  )
  image: string;
  @IsOptional()
  @IsUrl({ protocols: ['https', 'http'], require_tld: false })
  mobileImage?: string;
  @IsOptional() @IsString() @MaxLength(300) link?: string;
  @IsOptional() @IsString() @MaxLength(40) ctaLabel?: string;
  @IsOptional() @IsIn(['hero', 'promo']) position?: 'hero' | 'promo';
  @IsOptional() @IsIn(['light', 'dark']) theme?: 'light' | 'dark';
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(999)
  sortOrder?: number;
  @IsOptional() @IsBoolean() isActive?: boolean;
  @IsOptional() @Type(() => Date) @IsDate() startsAt?: Date;
  @IsOptional() @Type(() => Date) @IsDate() endsAt?: Date;
}

export class BannersQueryDto {
  @IsOptional() @IsIn(['hero', 'promo']) position?: 'hero' | 'promo';
}
