import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { UsersService } from '../../users/users.service';
import type { TokenPayload } from './jwt';
import { PERMISSION_KEY, type StaffPermission } from './permissions';

/**
 * Kiểm quyền theo tài khoản hiện tại trong DB (không tin role trong token):
 * admin qua mọi route, nhân viên chỉ qua route có permission được cấp, tài khoản bị khóa bị chặn.
 */
@Injectable()
export class PermissionsGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly users: UsersService,
  ) {}

  async canActivate(context: ExecutionContext) {
    const required = this.reflector.getAllAndOverride<
      StaffPermission | 'any' | null
    >(PERMISSION_KEY, [context.getHandler(), context.getClass()]);
    const request = context
      .switchToHttp()
      .getRequest<{ user?: TokenPayload }>();
    if (!request.user) throw new ForbiddenException('Vui lòng đăng nhập.');

    const account = await this.users.findAccessById(request.user.sub);
    if (!account || account.status === 'locked')
      throw new ForbiddenException('Tài khoản không còn quyền truy cập.');
    if (account.role === 'admin') return true;
    if (
      account.role === 'staff' &&
      required &&
      (required === 'any' || (account.permissions ?? []).includes(required))
    ) {
      return true;
    }
    throw new ForbiddenException('Bạn không có quyền sử dụng chức năng này.');
  }
}
