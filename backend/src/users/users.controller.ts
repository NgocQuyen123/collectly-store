import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  UseGuards,
} from '@nestjs/common';
import { AdminGuard } from '../common/auth/admin.guard';
import { CurrentUser } from '../common/auth/current-user.decorator';
import { JwtAuthGuard } from '../common/auth/jwt-auth.guard';
import type { TokenPayload } from '../common/auth/jwt';
import { DeleteAccountsDto } from './dto/delete-accounts.dto';
import { UpdateAccountRoleDto } from './dto/update-account-role.dto';
import { UpdateProfileDto } from './dto/update-profile.dto';
import { UsersService } from './users.service';

@Controller('users')
@UseGuards(JwtAuthGuard)
export class UsersController {
  constructor(private readonly users: UsersService) {}

  @Get()
  @UseGuards(AdminGuard)
  getAllAccounts() {
    return this.users.findAllAccounts();
  }

  @Delete('bulk')
  @UseGuards(AdminGuard)
  deleteAccounts(
    @CurrentUser() user: TokenPayload,
    @Body() dto: DeleteAccountsDto,
  ) {
    return this.users.deleteAccounts(dto.ids, user.sub);
  }

  @Patch(':id/role')
  @UseGuards(AdminGuard)
  updateAccountRole(
    @CurrentUser() user: TokenPayload,
    @Param('id') id: string,
    @Body() dto: UpdateAccountRoleDto,
  ) {
    return this.users.updateAccountRole(id, dto.role, user.sub);
  }

  @Get('me')
  getProfile(@CurrentUser() user: TokenPayload) {
    return this.users.findById(user.sub);
  }

  @Patch('me')
  updateProfile(
    @CurrentUser() user: TokenPayload,
    @Body() dto: UpdateProfileDto,
  ) {
    return this.users.updateProfile(user.sub, dto);
  }
}
