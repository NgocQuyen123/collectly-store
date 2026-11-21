import { Type } from 'class-transformer';
import {
  ArrayMinSize,
  IsArray,
  IsBoolean,
  IsMongoId,
  IsObject,
  IsString,
  ValidateIf,
  ValidateNested,
} from 'class-validator';
import { ProductVariantDto } from './product-variant.dto';

// Mirrors required fields and field types in database/db.js.
export class CreateProductDto {
  @IsString()
  name: string;

  @IsString()
  slug: string;

  @IsMongoId()
  categoryId: string;

  @ValidateIf((_object, value) => value !== undefined)
  @IsString()
  description?: string;

  // db.js constrains images to an array, but does not constrain its item types.
  @ValidateIf((_object, value) => value !== undefined)
  @IsArray()
  images?: unknown[];

  @ValidateIf((_object, value) => value !== undefined)
  @IsObject()
  specs?: Record<string, unknown>;

  @ValidateIf((_object, value) => value !== undefined)
  @IsBoolean()
  isActive?: boolean;

  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => ProductVariantDto)
  variants: ProductVariantDto[];
}
