import { IsOptional, IsString } from 'class-validator';

export class NotificationQueryDto {
  @IsOptional() @IsString() page?: string;
}
