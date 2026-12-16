import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import { UsersService } from '../../users/users.service';
import type { TokenPayload } from './jwt';

/** Chỉ admin (không gồm nhân viên). Route cho nhân viên dùng `@StaffAccess()`. */
@Injectable()
export class AdminGuard implements CanActivate {
  constructor(private readonly users: UsersService) {}

  async canActivate(context: ExecutionContext) {
    const request = context
      .switchToHttp()
      .getRequest<{ user?: TokenPayload }>();
    if (request.user?.role !== 'admin')
      throw new ForbiddenException(
        'Chỉ quản trị viên được thực hiện thao tác này',
      );
    const account = await this.users.findAccessById(request.user.sub);
    if (account?.role !== 'admin' || account.status === 'locked')
      throw new ForbiddenException('Tài khoản không còn quyền quản trị.');
    return true;
  }
}
