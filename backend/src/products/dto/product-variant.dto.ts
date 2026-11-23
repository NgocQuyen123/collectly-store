import { Type } from 'class-transformer';
import {
  ArrayMinSize,
  IsArray,
  IsNotEmpty,
  IsNumber,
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

  @IsNumber()
  @Min(0)
  price: number;

  @IsNumber()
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
