import {
  Controller,
  Get,
  Param,
  Patch,
  Query,
  UseGuards,
} from '@nestjs/common';
import { CurrentUser } from '../common/auth/current-user.decorator';
import { JwtAuthGuard } from '../common/auth/jwt-auth.guard';
import type { TokenPayload } from '../common/auth/jwt';
import { StaffAccess } from '../common/auth/permissions';
import { NotificationQueryDto } from './dto/notification-query.dto';
import { NotificationsService } from './notifications.service';

@Controller('notifications/me')
@UseGuards(JwtAuthGuard)
export class NotificationsController {
  constructor(private readonly notifications: NotificationsService) {}

  @Get()
  list(
    @CurrentUser() user: TokenPayload,
    @Query() query: NotificationQueryDto,
  ) {
    return this.notifications.listMine(user.sub, query.page);
  }

  @Patch('read-all')
  readAll(@CurrentUser() user: TokenPayload) {
    return this.notifications.markAllRead(user.sub);
  }

  @Patch(':id/read')
  read(@CurrentUser() user: TokenPayload, @Param('id') id: string) {
    return this.notifications.markRead(user.sub, id);
  }
}

/** Thông báo nội bộ cho admin/nhân viên (mọi nhân viên đều xem được). */
@Controller('admin/notifications')
export class StaffNotificationsController {
  constructor(private readonly notifications: NotificationsService) {}

  @Get()
  @StaffAccess('any')
  list(@Query() query: NotificationQueryDto) {
    return this.notifications.listStaff(query.page);
  }

  @Patch('read-all')
  @StaffAccess('any')
  readAll() {
    return this.notifications.markAllRead(null);
  }

  @Patch(':id/read')
  @StaffAccess('any')
  read(@Param('id') id: string) {
    return this.notifications.markRead(null, id);
  }
}
