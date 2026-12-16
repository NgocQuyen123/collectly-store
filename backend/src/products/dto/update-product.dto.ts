import { Type } from 'class-transformer';
import {
  ArrayMinSize,
  IsArray,
  IsBoolean,
  IsInt,
  IsMongoId,
  IsOptional,
  IsString,
  Matches,
  Min,
  ValidateIf,
  ValidateNested,
} from 'class-validator';
import { ProductSpecDto, ProductVariantDto } from './product-variant.dto';

export class UpdateProductDto {
  @IsOptional()
  @IsString()
  name?: string;

  @IsOptional()
  @IsString()
  slug?: string;

  @IsOptional()
  @IsMongoId({ message: 'categoryId phải là Mongo ObjectId hợp lệ' })
  categoryId?: string;

  /** `null` để bỏ thương hiệu. */
  @ValidateIf((_object, value) => value !== undefined && value !== null)
  @IsMongoId({ message: 'brandId phải là Mongo ObjectId hợp lệ' })
  brandId?: string | null;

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

  @IsOptional()
  @IsInt()
  @Min(1, { message: 'Khối lượng phải lớn hơn 0' })
  weight?: number;
  @IsOptional() @IsInt() @Min(0) length?: number;
  @IsOptional() @IsInt() @Min(0) width?: number;
  @IsOptional() @IsInt() @Min(0) height?: number;

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ProductSpecDto)
  specs?: ProductSpecDto[];

  @IsOptional()
  @IsArray()
  @ArrayMinSize(1, { message: 'Sản phẩm cần ít nhất một phiên bản' })
  @ValidateNested({ each: true })
  @Type(() => ProductVariantDto)
  variants?: ProductVariantDto[];
}
