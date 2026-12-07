import {
  IsMongoId,
  IsNumber,
  IsString,
  Matches,
  ValidateIf,
} from 'class-validator';
import { CATEGORY_IMAGE_PATTERN } from '../category-image';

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
  @Matches(CATEGORY_IMAGE_PATTERN, {
    message:
      'image phải là URL ảnh Cloudinary (https://res.cloudinary.com/.../image/upload/...) hoặc chuỗi rỗng',
  })
  image?: string;

  @ValidateIf((_object, value) => value !== undefined)
  @IsNumber()
  order?: number;
}
