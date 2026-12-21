import {
  ArrayUnique,
  IsArray,
  IsEmail,
  IsIn,
  IsOptional,
  IsString,
  MaxLength,
  MinLength,
} from 'class-validator';
import {
  STAFF_PERMISSIONS,
  type StaffPermission,
} from '../../common/auth/permissions';

export class ListUsersQueryDto {
  @IsOptional() @IsIn(['customer', 'staff', 'admin']) role?: string;
  @IsOptional() @IsIn(['active', 'locked']) status?: string;
  @IsOptional() @IsString() @MaxLength(100) search?: string;
  @IsOptional() @IsString() page?: string;
  @IsOptional() @IsString() limit?: string;
}

/** Khóa / mở khóa tài khoản kèm lý do (UC33). */
export class UpdateUserStatusDto {
  @IsIn(['active', 'locked']) status: 'active' | 'locked';
  @IsOptional() @IsString() @MaxLength(300) reason?: string;
}

/** Tạo tài khoản nhân viên với quyền hạn chế (UC39). */
export class CreateStaffDto {
  @IsString() @MinLength(2) @MaxLength(120) name: string;
  @IsEmail({}, { message: 'Email không hợp lệ' }) email: string;
  @IsString()
  @MinLength(8, { message: 'Mật khẩu tối thiểu 8 ký tự' })
  password: string;
  @IsArray()
  @ArrayUnique()
  @IsIn(STAFF_PERMISSIONS, { each: true })
  permissions: StaffPermission[];
}

/** Sửa thông tin nhân viên (admin). */
export class UpdateStaffDto {
  @IsOptional() @IsString() @MinLength(2) @MaxLength(120) name?: string;
  @IsOptional() @IsEmail({}, { message: 'Email không hợp lệ' }) email?: string;
  @IsOptional() @IsString() @MaxLength(20) phone?: string;
}

/** Đặt lại mật khẩu nhân viên; bỏ trống = hệ thống tạo mật khẩu tạm. */
export class ResetStaffPasswordDto {
  @IsOptional()
  @IsString()
  @MinLength(8, { message: 'Mật khẩu tối thiểu 8 ký tự' })
  @MaxLength(100)
  password?: string;
}

export class UpdatePermissionsDto {
  @IsArray()
  @ArrayUnique()
  @IsIn(STAFF_PERMISSIONS, { each: true })
  permissions: StaffPermission[];
}
