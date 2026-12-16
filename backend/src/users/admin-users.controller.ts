import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { CurrentUser } from '../common/auth/current-user.decorator';
import type { TokenPayload } from '../common/auth/jwt';
import { StaffAccess } from '../common/auth/permissions';
import { AdminUsersService } from './admin-users.service';
import {
  CreateStaffDto,
  ListUsersQueryDto,
  UpdatePermissionsDto,
  UpdateUserStatusDto,
} from './dto/admin-users.dto';

/** Quản lý khách hàng (quyền `customers`) và nhân viên (chỉ admin). */
@Controller('admin/users')
export class AdminUsersController {
  constructor(private readonly adminUsers: AdminUsersService) {}

  @Get()
  @StaffAccess('customers')
  list(@Query() query: ListUsersQueryDto) {
    return this.adminUsers.list(query);
  }

  @Get(':id')
  @StaffAccess('customers')
  detail(@Param('id') id: string) {
    return this.adminUsers.detail(id);
  }

  @Patch(':id/status')
  @StaffAccess('customers')
  updateStatus(
    @Param('id') id: string,
    @Body() dto: UpdateUserStatusDto,
    @CurrentUser() user: TokenPayload,
  ) {
    return this.adminUsers.updateStatus(id, dto, user.sub);
  }

  @Post('staff')
  @StaffAccess()
  createStaff(@Body() dto: CreateStaffDto) {
    return this.adminUsers.createStaff(dto);
  }

  @Patch(':id/permissions')
  @StaffAccess()
  updatePermissions(
    @Param('id') id: string,
    @Body() dto: UpdatePermissionsDto,
  ) {
    return this.adminUsers.updatePermissions(id, dto);
  }
}
