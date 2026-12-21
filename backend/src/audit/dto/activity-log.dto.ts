import {
  IsIn,
  IsMongoId,
  IsOptional,
  IsString,
  MaxLength,
} from 'class-validator';

export class ActivityLogQueryDto {
  @IsOptional() @IsMongoId() actorId?: string;
  @IsOptional() @IsString() @MaxLength(30) module?: string;
  @IsOptional() @IsIn(['true', 'false']) success?: string;
  @IsOptional() @IsString() from?: string;
  @IsOptional() @IsString() to?: string;
  @IsOptional() @IsString() page?: string;
}
