import { Type } from 'class-transformer';
import {
  IsIn,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import { MEDIA_FOLDER_KEYS, type MediaFolderKey } from '../media-library';

export class ListMediaDto {
  @IsOptional()
  @IsIn(MEDIA_FOLDER_KEYS, { message: 'Thư mục ảnh không hợp lệ' })
  folder?: MediaFolderKey;

  @IsOptional() @IsString() @MaxLength(500) cursor?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit?: number;
}

export class DeleteMediaDto {
  @IsString()
  @IsNotEmpty({ message: 'Thiếu mã ảnh' })
  @MaxLength(300)
  @Matches(/^[\w\-./]+$/, { message: 'Mã ảnh không hợp lệ' })
  publicId: string;
}
