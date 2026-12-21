import { Body, Controller, Get, Put } from '@nestjs/common';
import { StaffAccess } from '../common/auth/permissions';
import { UpdatePaymentSettingsDto } from './dto/payment-settings.dto';
import { PaymentSettingsService } from './payment-settings.service';

/** Chỉ admin: đổi tài khoản nhận tiền ảnh hưởng trực tiếp tới dòng tiền. */
@Controller('admin/payments/settings')
@StaffAccess()
export class PaymentSettingsController {
  constructor(private readonly settings: PaymentSettingsService) {}

  @Get()
  get() {
    return this.settings.getForAdmin();
  }

  @Put()
  update(@Body() dto: UpdatePaymentSettingsDto) {
    return this.settings.update(dto);
  }
}
