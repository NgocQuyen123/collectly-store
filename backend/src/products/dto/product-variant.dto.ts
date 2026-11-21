import { IsNumber, IsString, Min, ValidateIf } from 'class-validator';

// Mirrors products.variants.items in database/db.js.
export class ProductVariantDto {
  @IsString()
  sku: string;

  @ValidateIf((_object, value) => value !== undefined)
  @IsString()
  color?: string;

  @ValidateIf((_object, value) => value !== undefined)
  @IsString()
  storage?: string;

  @IsNumber()
  @Min(0)
  price: number;

  @IsNumber()
  @Min(0)
  stock: number;
}
