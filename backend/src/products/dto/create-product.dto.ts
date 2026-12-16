import { Type } from 'class-transformer';
import {
  ArrayMinSize,
  IsArray,
  IsBoolean,
  IsInt,
  IsMongoId,
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
  Min,
  ValidateNested,
} from 'class-validator';
import { ProductSpecDto, ProductVariantDto } from './product-variant.dto';

export class CreateProductDto {
  @IsString()
  @IsNotEmpty()
  name: string;

  @IsString()
  @IsNotEmpty()
  slug: string;

  @IsMongoId({ message: 'categoryId phải là Mongo ObjectId hợp lệ' })
  categoryId: string;

  @IsOptional()
  @IsMongoId({ message: 'brandId phải là Mongo ObjectId hợp lệ' })
  brandId?: string;

  @IsOptional()
  @IsString()
  description?: string;

  /** URL ảnh bìa (upload qua `POST /products/upload`); chuỗi rỗng = bỏ ảnh bìa. */
  @IsOptional()
  @IsString()
  @Matches(/^$|^https?:\/\/\S+$/, { message: 'Ảnh bìa phải là URL ảnh hợp lệ' })
  coverImage?: string;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;

  @IsOptional()
  @IsBoolean()
  isFeatured?: boolean;

  /** Bắt buộc để tính phí vận chuyển (UC23 3a). */
  @IsInt({ message: 'Vui lòng nhập khối lượng (gram)' })
  @Min(1, { message: 'Khối lượng phải lớn hơn 0' })
  weight: number;

  @IsOptional() @IsInt() @Min(0) length?: number;
  @IsOptional() @IsInt() @Min(0) width?: number;
  @IsOptional() @IsInt() @Min(0) height?: number;

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ProductSpecDto)
  specs?: ProductSpecDto[];

  @IsArray()
  @ArrayMinSize(1, { message: 'Sản phẩm cần ít nhất một phiên bản' })
  @ValidateNested({ each: true })
  @Type(() => ProductVariantDto)
  variants: ProductVariantDto[];
}
