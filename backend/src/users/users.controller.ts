import { Body, Controller, Get, Patch, Req, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../common/auth/jwt-auth.guard';
import { UpdateProfileDto } from './dto/update-profile.dto';
import { UsersService } from './users.service';

@Controller('users')
@UseGuards(JwtAuthGuard)
export class UsersController {
  constructor(private readonly users: UsersService) {}
  @Get('me') getProfile(@Req() request: { user: { sub: string } }) { return this.users.findById(request.user.sub); }
  @Patch('me') updateProfile(@Req() request: { user: { sub: string } }, @Body() dto: UpdateProfileDto) {
    return this.users.updateProfile(request.user.sub, dto);
  }
}
