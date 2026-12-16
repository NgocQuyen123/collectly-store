import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  Patch,
  Post,
  Put,
} from '@nestjs/common';
import { StaffAccess } from '../common/auth/permissions';
import {
  RuleStatusDto,
  ShippingRuleDto,
  TestConnectionDto,
  UpdateShippingSettingsDto,
} from './dto/shipping-admin.dto';
import { ShippingRulesService } from './shipping-rules.service';
import { ShippingSettingsService } from './shipping-settings.service';

/** Cài đặt vận chuyển ViettelPost (UC29, chỉ admin). */
@Controller('admin/shipping/settings')
@StaffAccess()
export class AdminShippingSettingsController {
  constructor(private readonly settings: ShippingSettingsService) {}

  @Get()
  get() {
    return this.settings.getForAdmin();
  }

  @Put()
  update(@Body() dto: UpdateShippingSettingsDto) {
    return this.settings.update(dto);
  }

  @Post('test')
  @HttpCode(200)
  test(@Body() dto: TestConnectionDto) {
    return this.settings.testConnection(dto.token);
  }
}

/** Quy tắc miễn phí vận chuyển theo khu vực (UC30, quyền `marketing`). */
@Controller('admin/shipping/rules')
@StaffAccess('marketing')
export class AdminShippingRulesController {
  constructor(private readonly rules: ShippingRulesService) {}

  @Get()
  list() {
    return this.rules.list();
  }

  @Post()
  create(@Body() dto: ShippingRuleDto) {
    return this.rules.create(dto);
  }

  @Put(':id')
  update(@Param('id') id: string, @Body() dto: ShippingRuleDto) {
    return this.rules.update(id, dto);
  }

  @Patch(':id/status')
  setActive(@Param('id') id: string, @Body() dto: RuleStatusDto) {
    return this.rules.setActive(id, dto.isActive);
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.rules.remove(id);
  }
}
