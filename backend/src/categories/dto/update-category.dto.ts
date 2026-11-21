import { IsMongoId, IsNumber, IsString, ValidateIf } from 'class-validator';

export class UpdateCategoryDto {
  @ValidateIf((_object, value) => value !== undefined)
  @IsString()
  name?: string;

  @ValidateIf((_object, value) => value !== undefined)
  @IsString()
  slug?: string;

  @ValidateIf((_object, value) => value !== undefined && value !== null)
  @IsMongoId()
  parentId?: string | null;

  @ValidateIf((_object, value) => value !== undefined)
  @IsString()
  image?: string;

  @ValidateIf((_object, value) => value !== undefined)
  @IsNumber()
  order?: number;
}
