import { IsMongoId, IsString, Matches } from 'class-validator';

/** Bước 2 đăng nhập quản trị: mã 6 số gửi qua email. */
export class VerifyLoginCodeDto {
  @IsMongoId({ message: 'Phiên đăng nhập không hợp lệ' }) challengeId: string;

  @IsString()
  @Matches(/^\s*\d{6}\s*$/, { message: 'Mã đăng nhập gồm 6 chữ số' })
  code: string;
}

export class ResendLoginCodeDto {
  @IsMongoId({ message: 'Phiên đăng nhập không hợp lệ' }) challengeId: string;
}
