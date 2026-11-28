import { Body, Controller, Delete, Get, Param, Patch, Req, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../common/auth/jwt-auth.guard';
import { AdminGuard } from '../common/auth/admin.guard';
import { DeleteAccountsDto } from './dto/delete-accounts.dto';
import { UpdateAccountRoleDto } from './dto/update-account-role.dto';
import { UpdateProfileDto } from './dto/update-profile.dto';
import { UsersService } from './users.service';

@Controller('users')
@UseGuards(JwtAuthGuard)
export class UsersController {
  constructor(private readonly users: UsersService) {}
  @Get() @UseGuards(AdminGuard) getAllAccounts() { return this.users.findAllAccounts(); }
  @Delete('bulk') @UseGuards(AdminGuard) deleteAccounts(
    @Req() request: { user: { sub: string } },
    @Body() dto: DeleteAccountsDto,
  ) {
    return this.users.deleteAccounts(dto.ids, request.user.sub);
  }
  @Patch(':id/role') @UseGuards(AdminGuard) updateAccountRole(
    @Req() request: { user: { sub: string } },
    @Param('id') id: string,
    @Body() dto: UpdateAccountRoleDto,
  ) {
    return this.users.updateAccountRole(id, dto.role, request.user.sub);
  }
  @Get('me') getProfile(@Req() request: { user: { sub: string } }) { return this.users.findById(request.user.sub); }
  @Patch('me') updateProfile(@Req() request: { user: { sub: string } }, @Body() dto: UpdateProfileDto) {
    return this.users.updateProfile(request.user.sub, dto);
  }
}
