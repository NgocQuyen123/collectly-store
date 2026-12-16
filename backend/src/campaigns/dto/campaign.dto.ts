import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsBoolean,
  IsDate,
  IsIn,
  IsInt,
  IsMongoId,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUrl,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator';

export class CampaignAudienceDto {
  @IsIn(['all', 'province', 'purchased']) type:
    'all' | 'province' | 'purchased';

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(63)
  @Type(() => Number)
  @IsInt({ each: true })
  @Min(1, { each: true })
  provinceIds?: number[];

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(50)
  @IsMongoId({ each: true })
  productIds?: string[];
}

export class CampaignDto {
  @IsString()
  @IsNotEmpty({ message: 'Vui lòng nhập tên chiến dịch' })
  @MaxLength(120)
  name: string;
  @IsString()
  @IsNotEmpty({ message: 'Vui lòng nhập tiêu đề thông báo' })
  @MaxLength(120)
  title: string;
  @IsString()
  @IsNotEmpty({ message: 'Vui lòng nhập nội dung' })
  @MaxLength(1000)
  body: string;
  @IsOptional()
  @IsUrl({ protocols: ['https', 'http'], require_tld: false })
  image?: string;
  @IsOptional() @IsString() @MaxLength(300) link?: string;
  @IsOptional() @IsString() @MaxLength(40) couponCode?: string;
  @ValidateNested()
  @Type(() => CampaignAudienceDto)
  audience: CampaignAudienceDto;
  @IsBoolean() sendWeb: boolean;
  @IsBoolean() sendEmail: boolean;
  /** Bỏ trống = lưu nháp; `sendNow` = gửi ngay. */
  @IsOptional() @Type(() => Date) @IsDate() scheduledAt?: Date;
  @IsOptional() @IsBoolean() sendNow?: boolean;
}

export class AudiencePreviewDto {
  @ValidateNested()
  @Type(() => CampaignAudienceDto)
  audience: CampaignAudienceDto;
}
