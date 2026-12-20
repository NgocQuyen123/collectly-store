import { Controller, Get } from '@nestjs/common';
import { CurrentUser } from '../common/auth/current-user.decorator';
import type { TokenPayload } from '../common/auth/jwt';
import { StaffAccess } from '../common/auth/permissions';
import { NavBadgesService } from './nav-badges.service';

/** Số việc cần xử lý cho huy hiệu menu quản trị (lọc theo quyền của người gọi). */
@Controller('admin/nav-badges')
@StaffAccess('any')
export class NavBadgesController {
  constructor(private readonly badges: NavBadgesService) {}

  @Get()
  get(@CurrentUser() user: TokenPayload) {
    return this.badges.forUser(user.sub);
  }
}
