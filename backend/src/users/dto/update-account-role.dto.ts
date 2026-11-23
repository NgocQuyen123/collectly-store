import { IsIn } from 'class-validator';

/** Vai trò hợp lệ để admin gán cho một tài khoản. */
export class UpdateAccountRoleDto {
  @IsIn(['customer', 'admin'])
  role: 'customer' | 'admin';
}
