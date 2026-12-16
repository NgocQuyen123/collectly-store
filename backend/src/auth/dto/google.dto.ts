import { IsString, MinLength } from 'class-validator';

export class GoogleCredentialDto {
  @IsString() @MinLength(10) credential: string;
}
