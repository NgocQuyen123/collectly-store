import { Body, Controller, Get, Param, Post } from '@nestjs/common';
import { CurrentUser } from '../common/auth/current-user.decorator';
import type { TokenPayload } from '../common/auth/jwt';
import { StaffAccess } from '../common/auth/permissions';
import { CreateOrderRefundDto } from './dto/order-refund.dto';
import { OrderRefundsService } from './order-refunds.service';

/** Hoàn tiền theo đơn — cần quyền "Giao dịch & hoàn tiền". */
@Controller('admin/orders')
@StaffAccess('payments')
export class AdminOrderRefundsController {
  constructor(private readonly refunds: OrderRefundsService) {}

  @Get(':id/refunds')
  summary(@Param('id') id: string) {
    return this.refunds.summary(id);
  }

  @Post(':id/refunds')
  create(
    @Param('id') id: string,
    @Body() dto: CreateOrderRefundDto,
    @CurrentUser() user: TokenPayload,
  ) {
    return this.refunds.create(id, dto, user.sub);
  }
}
