import { IsString, MinLength } from 'class-validator';

export class FacebookTokenDto {
  @IsString() @MinLength(10) accessToken: string;
}
