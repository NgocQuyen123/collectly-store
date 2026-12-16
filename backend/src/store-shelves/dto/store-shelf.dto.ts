import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayUnique,
  IsArray,
  IsBoolean,
  IsIn,
  IsInt,
  IsMongoId,
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
  Max,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator';

export const MAX_SHELF_PRODUCTS = 24;
export const MAX_SHELF_CARDS = 12;

/** Đường dẫn trong site (`/san-pham…`) hoặc URL http(s). */
const LINK_PATTERN = /^$|^\/\S*$|^https?:\/\/\S+$/;

export class StoreShelfCardDto {
  @IsOptional() @IsString() @MaxLength(40) eyebrow?: string;

  @IsString()
  @IsNotEmpty({ message: 'Vui lòng nhập tiêu đề thẻ' })
  @MaxLength(120)
  title: string;

  @IsOptional() @IsString() @MaxLength(160) subtitle?: string;

  @IsString()
  @Matches(/^https?:\/\/\S+$/, { message: 'Thẻ quảng bá cần có ảnh' })
  image: string;

  @IsOptional()
  @IsString()
  @Matches(LINK_PATTERN, {
    message: 'Liên kết phải bắt đầu bằng / hoặc http(s)://',
  })
  href?: string;

  @IsOptional() @IsIn(['light', 'dark']) theme?: 'light' | 'dark';
  @IsOptional() @IsBoolean() showArrow?: boolean;
  @IsOptional() @IsBoolean() wide?: boolean;

  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(MAX_SHELF_PRODUCTS + MAX_SHELF_CARDS)
  position: number;
}

export class StoreShelfDto {
  @IsString()
  @IsNotEmpty({ message: 'Vui lòng nhập tiêu đề kệ' })
  @MaxLength(80)
  title: string;

  @IsOptional() @IsString() @MaxLength(160) subtitle?: string;

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(MAX_SHELF_PRODUCTS, {
    message: `Mỗi kệ tối đa ${MAX_SHELF_PRODUCTS} sản phẩm`,
  })
  @ArrayUnique({ message: 'Sản phẩm bị chọn trùng' })
  @IsMongoId({ each: true, message: 'ID sản phẩm không hợp lệ' })
  productIds?: string[];

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(MAX_SHELF_CARDS, {
    message: `Mỗi kệ tối đa ${MAX_SHELF_CARDS} thẻ quảng bá`,
  })
  @ValidateNested({ each: true })
  @Type(() => StoreShelfCardDto)
  cards?: StoreShelfCardDto[];

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(999)
  sortOrder?: number;

  @IsOptional() @IsBoolean() isActive?: boolean;
}

/** Thứ tự mới của toàn bộ kệ trang Cửa Hàng. */
export class ReorderShelvesDto {
  @IsArray()
  @ArrayMaxSize(100)
  @ArrayUnique()
  @IsMongoId({ each: true })
  ids: string[];
}

export class ShelfVisibilityDto {
  @IsBoolean() isActive: boolean;
}
