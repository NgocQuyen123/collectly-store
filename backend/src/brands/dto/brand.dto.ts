import {
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
} from 'class-validator';

const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export class CreateBrandDto {
  @IsString()
  @IsNotEmpty({ message: 'Vui lòng nhập tên thương hiệu' })
  @MaxLength(120)
  name: string;
  @Matches(SLUG, { message: 'Slug chỉ gồm chữ thường, số và dấu gạch ngang' })
  slug: string;
  @IsOptional() @IsString() @MaxLength(500) logo?: string;
  @IsOptional() @IsString() @MaxLength(2000) description?: string;
}

export class UpdateBrandDto {
  @IsOptional() @IsString() @IsNotEmpty() @MaxLength(120) name?: string;
  @IsOptional()
  @Matches(SLUG, { message: 'Slug chỉ gồm chữ thường, số và dấu gạch ngang' })
  slug?: string;
  @IsOptional() @IsString() @MaxLength(500) logo?: string;
  @IsOptional() @IsString() @MaxLength(2000) description?: string;
}
