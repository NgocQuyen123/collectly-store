import { IsEmail, IsOptional, IsString, MinLength } from 'class-validator';

export class LoginDto {
  @IsOptional() @IsString() @MinLength(2) username?: string;
  @IsOptional() @IsEmail() email?: string;
  @IsString() @MinLength(8) password: string;
}
