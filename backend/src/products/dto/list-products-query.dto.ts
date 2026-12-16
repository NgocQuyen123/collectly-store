import {
  IsIn,
  IsMongoId,
  IsNumberString,
  IsOptional,
  IsString,
  MaxLength,
} from 'class-validator';

export const PRODUCT_SORTS = [
  'newest',
  'price_asc',
  'price_desc',
  'bestselling',
  'rating',
  'relevance',
] as const;

/** Bộ lọc danh sách sản phẩm phía khách (UC08, UC09, UC10). */
export class ListProductsQueryDto {
  @IsOptional() @IsString() @MaxLength(100) q?: string;
  @IsOptional() @IsMongoId() category?: string;
  @IsOptional() @IsMongoId() brand?: string;
  @IsOptional() @IsNumberString() minPrice?: string;
  @IsOptional() @IsNumberString() maxPrice?: string;
  @IsOptional() @IsIn(['1', '2', '3', '4', '5']) minRating?: string;
  @IsOptional() @IsString() @MaxLength(60) color?: string;
  @IsOptional() @IsString() @MaxLength(60) storage?: string;
  @IsOptional() @IsString() @MaxLength(60) ram?: string;
  @IsOptional() @IsIn(PRODUCT_SORTS) sort?: (typeof PRODUCT_SORTS)[number];
  @IsOptional() @IsNumberString() page?: string;
  @IsOptional() @IsNumberString() limit?: string;
}

/** Bộ lọc danh sách sản phẩm trong trang quản trị. */
export class AdminProductsQueryDto {
  @IsOptional() @IsMongoId() categoryId?: string;
  @IsOptional() @IsString() @MaxLength(100) search?: string;
}
