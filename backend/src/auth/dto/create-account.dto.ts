import { IsIn, IsOptional } from 'class-validator';
import { RegisterDto } from './register.dto';

/** Dữ liệu tạo tài khoản trong trang quản trị; role mặc định là customer. */
export class CreateAccountDto extends RegisterDto {
  @IsOptional()
  @IsIn(['customer', 'admin'])
  role?: 'customer' | 'admin';
}
