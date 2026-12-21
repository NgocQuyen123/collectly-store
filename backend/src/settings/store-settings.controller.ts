import { Body, Controller, Get, Put } from '@nestjs/common';
import { CurrentUser } from '../common/auth/current-user.decorator';
import type { TokenPayload } from '../common/auth/jwt';
import { StaffAccess } from '../common/auth/permissions';
import { UpdateStoreSettingsDto } from './dto/store-settings.dto';
import { StoreSettingsService } from './store-settings.service';

@Controller('admin/settings')
@StaffAccess()
export class StoreSettingsController {
  constructor(private readonly settings: StoreSettingsService) {}

  @Get()
  get() {
    return this.settings.get();
  }

  @Put()
  update(
    @Body() dto: UpdateStoreSettingsDto,
    @CurrentUser() user: TokenPayload,
  ) {
    return this.settings.update(dto, user.sub);
  }
}
