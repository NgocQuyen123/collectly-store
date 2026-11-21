import { IsMongoId, IsNumber, IsString, ValidateIf } from 'class-validator';

// Mirrors the categories $jsonSchema in database/db.js.
export class CreateCategoryDto {
  @IsString()
  name: string;

  @IsString()
  slug: string;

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
