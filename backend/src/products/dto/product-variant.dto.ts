import { Type } from 'class-transformer';
import {
  ArrayMinSize,
  IsArray,
  IsInt,
  IsNotEmpty,
  IsObject,
  IsOptional,
  IsString,
  Matches,
  Min,
  ValidateNested,
} from 'class-validator';

export class VariantImageDto {
  @IsString()
  @IsNotEmpty()
  url: string;

  @IsOptional()
  @IsString()
  alt?: string;
}

export class VariantColorDto {
  @IsString()
  @IsNotEmpty()
  name: string;

  @IsString()
  @Matches(/^#[0-9a-fA-F]{6}$/, {
    message: 'Mã màu hex phải đúng định dạng #RRGGBB (ví dụ: #e3e4e5)',
  })
  hex: string;

  @IsArray()
  @ArrayMinSize(1, { message: 'Mỗi màu phải có ít nhất 1 ảnh' })
  @ValidateNested({ each: true })
  @Type(() => VariantImageDto)
  images: VariantImageDto[];
}

export class ProductVariantDto {
  @IsString()
  @IsNotEmpty()
  sku: string;

  @IsInt({ message: 'Giá phải là số nguyên VND' })
  @Min(0)
  price: number;

  @IsOptional()
  @IsInt({ message: 'Giá gốc phải là số nguyên VND' })
  @Min(0)
  compareAtPrice?: number;

  @IsInt()
  @Min(0)
  stock: number;

  @IsOptional()
  @IsObject()
  options?: Record<string, unknown>;

  @IsObject()
  @ValidateNested()
  @Type(() => VariantColorDto)
  color: VariantColorDto;
}

export class ProductSpecDto {
  @IsString() @IsNotEmpty() name: string;
  @IsString() @IsNotEmpty() value: string;
}
