import { Body, Controller, Get, Put, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../common/auth/jwt-auth.guard';
import { StaffAccess } from '../common/auth/permissions';
import { UpdateStoreProfileDto } from './dto/store-profile.dto';
import { StoreProfileService } from './store-profile.service';

/** Người đăng nhập đọc được để in hóa đơn của mình. */
@Controller('store-profile')
@UseGuards(JwtAuthGuard)
export class StoreProfileController {
  constructor(private readonly profile: StoreProfileService) {}

  @Get()
  get() {
    return this.profile.get();
  }
}

@Controller('admin/store-profile')
@StaffAccess()
export class AdminStoreProfileController {
  constructor(private readonly profile: StoreProfileService) {}

  @Put()
  update(@Body() dto: UpdateStoreProfileDto) {
    return this.profile.update(dto);
  }
}
