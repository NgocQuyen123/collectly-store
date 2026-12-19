import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsBoolean,
  IsIn,
  IsInt,
  IsMongoId,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUrl,
  Max,
  MaxLength,
  Min,
} from 'class-validator';

export class UpsertReviewDto {
  @IsMongoId() productId: string;

  @Type(() => Number)
  @IsInt({ message: 'Vui lòng chọn số sao' })
  @Min(1, { message: 'Vui lòng chọn số sao' })
  @Max(5)
  rating: number;

  @IsOptional() @IsString() @MaxLength(2000) content?: string;

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(5, { message: 'Tối đa 5 ảnh' })
  @IsUrl({ protocols: ['https', 'http'], require_tld: false }, { each: true })
  images?: string[];
}

export class ProductReviewsQueryDto {
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(5) rating?: number;
  @IsOptional() @IsIn(['true']) withImages?: string;
  @IsOptional() @IsString() page?: string;
}

export class AdminReviewsQueryDto {
  @IsOptional() @IsIn(['visible', 'hidden']) status?: string;
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(5) rating?: number;
  @IsOptional() @IsMongoId() productId?: string;
  @IsOptional() @IsMongoId() categoryId?: string;
  @IsOptional() @IsIn(['true', 'false']) replied?: string;
  @IsOptional() @IsString() page?: string;
}

export class ReviewVisibilityDto {
  @IsBoolean() hidden: boolean;
}

export class ReviewReplyDto {
  @IsString()
  @IsNotEmpty({ message: 'Vui lòng nhập nội dung phản hồi' })
  @MaxLength(1000)
  content: string;
}
