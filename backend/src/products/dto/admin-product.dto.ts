import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsIn,
  IsInt,
  IsMongoId,
  IsNumberString,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
  ValidateIf,
} from 'class-validator';

export const ADMIN_PRODUCT_SORTS = [
  'newest',
  'oldest',
  'name',
  'price_asc',
  'price_desc',
  'stock_asc',
  'bestselling',
] as const;
export type AdminProductSort = (typeof ADMIN_PRODUCT_SORTS)[number];

/** Danh sách sản phẩm có phân trang + lọc cho trang quản trị. */
export class AdminProductPageQueryDto {
  /** Tìm theo tên hoặc mã SKU. */
  @IsOptional() @IsString() @MaxLength(100) search?: string;
  /** Danh mục cha → gồm cả danh mục con. */
  @IsOptional() @IsMongoId() categoryId?: string;
  @IsOptional() @IsMongoId() brandId?: string;
  @IsOptional() @IsIn(['active', 'hidden']) status?: 'active' | 'hidden';
  /** `out` = mọi phiên bản hết hàng; `low` = có phiên bản chạm ngưỡng sắp hết. */
  @IsOptional() @IsIn(['out', 'low']) stock?: 'out' | 'low';
  @IsOptional() @IsIn(['true']) featured?: 'true';
  @IsOptional() @IsIn(ADMIN_PRODUCT_SORTS) sort?: AdminProductSort;
  @IsOptional() @IsNumberString() page?: string;
  @IsOptional() @IsNumberString() limit?: string;
}

export const BULK_PRODUCT_ACTIONS = [
  'show',
  'hide',
  'feature',
  'unfeature',
  'category',
  'price',
] as const;
export type BulkProductAction = (typeof BULK_PRODUCT_ACTIONS)[number];

/** Thao tác hàng loạt trên sản phẩm đã chọn (xoá hàng loạt nằm ở module catalog). */
export class BulkProductsDto {
  @IsArray()
  @ArrayMinSize(1, { message: 'Chưa chọn sản phẩm nào' })
  @ArrayMaxSize(200)
  @IsMongoId({ each: true })
  ids: string[];

  @IsIn(BULK_PRODUCT_ACTIONS) action: BulkProductAction;

  @ValidateIf((dto: BulkProductsDto) => dto.action === 'category')
  @IsMongoId({ message: 'Vui lòng chọn danh mục' })
  categoryId?: string;

  /** Đổi giá theo %: -30 = giảm 30%, 10 = tăng 10% (làm tròn tới 1.000đ). */
  @ValidateIf((dto: BulkProductsDto) => dto.action === 'price')
  @Type(() => Number)
  @IsInt({ message: 'Phần trăm phải là số nguyên' })
  @Min(-90)
  @Max(500)
  percent?: number;
}

export class ProductIdsDto {
  @IsArray()
  @ArrayMinSize(1, { message: 'Chưa chọn sản phẩm nào' })
  @ArrayMaxSize(200)
  @IsMongoId({ each: true })
  ids: string[];
}
