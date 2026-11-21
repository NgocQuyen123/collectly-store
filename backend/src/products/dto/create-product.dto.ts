import { Type } from 'class-transformer';
import { IsArray, IsBoolean, IsMongoId, IsNumber, IsObject, IsOptional, IsString, Min, ValidateNested } from 'class-validator';

export class ProductVariantDto {
  @IsString() sku: string;
  @IsOptional() @IsString() color?: string;
  @IsOptional() @IsString() storage?: string;
  @Type(() => Number) @IsNumber() @Min(0) price: number;
  @Type(() => Number) @IsNumber() @Min(0) stock: number;
}

export class CreateProductDto {
  @IsString() name: string;
  @IsString() slug: string;
  @IsMongoId() categoryId: string;
  @IsOptional() @IsString() description?: string;
  @IsOptional() @IsArray() @IsString({ each: true }) images?: string[];
  @IsOptional() @IsObject() specs?: Record<string, unknown>;
  @IsOptional() @IsBoolean() isActive?: boolean;
  @IsArray() @ValidateNested({ each: true }) @Type(() => ProductVariantDto) variants: ProductVariantDto[];
}

export class UpdateProductDto {
  @IsOptional() @IsString() name?: string;
  @IsOptional() @IsString() slug?: string;
  @IsOptional() @IsMongoId() categoryId?: string;
  @IsOptional() @IsString() description?: string;
  @IsOptional() @IsArray() @IsString({ each: true }) images?: string[];
  @IsOptional() @IsObject() specs?: Record<string, unknown>;
  @IsOptional() @IsBoolean() isActive?: boolean;
  @IsOptional() @IsArray() @ValidateNested({ each: true }) @Type(() => ProductVariantDto) variants?: ProductVariantDto[];
}
