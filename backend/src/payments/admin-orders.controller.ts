import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { AdminGuard } from '../common/auth/admin.guard';
import { JwtAuthGuard } from '../common/auth/jwt-auth.guard';
import { PaymentsService } from './payments.service';

@Controller('admin/orders')
@UseGuards(JwtAuthGuard, AdminGuard)
export class AdminOrdersController {
  constructor(private readonly payments: PaymentsService) {}

  @Get()
  listOrders(
    @Query('search') search?: string,
    @Query('paymentStatus') paymentStatus?: string,
    @Query('status') status?: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    return this.payments.listAdminOrders({ search, paymentStatus, status, page, limit });
  }
}
