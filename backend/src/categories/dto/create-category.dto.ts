import { IsMongoId, IsNumber, IsOptional, IsString, Min } from 'class-validator';

export class CreateCategoryDto {
  @IsString() name: string;
  @IsString() slug: string;
  @IsOptional() @IsMongoId() parentId?: string;
  @IsOptional() @IsString() image?: string;
  @IsOptional() @IsNumber() @Min(0) order?: number;
}

export class UpdateCategoryDto {
  @IsOptional() @IsString() name?: string;
  @IsOptional() @IsString() slug?: string;
  @IsOptional() @IsMongoId() parentId?: string;
  @IsOptional() @IsString() image?: string;
  @IsOptional() @IsNumber() @Min(0) order?: number;
}
