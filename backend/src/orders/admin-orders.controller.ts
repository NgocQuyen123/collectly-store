import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { AdminGuard } from '../common/auth/admin.guard';
import { JwtAuthGuard } from '../common/auth/jwt-auth.guard';
import { AdminOrdersService } from './admin-orders.service';

@Controller('admin/orders')
@UseGuards(JwtAuthGuard, AdminGuard)
export class AdminOrdersController {
  constructor(private readonly adminOrders: AdminOrdersService) {}

  @Get()
  listOrders(
    @Query('search') search?: string,
    @Query('paymentStatus') paymentStatus?: string,
    @Query('status') status?: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    return this.adminOrders.list({
      search,
      paymentStatus,
      status,
      page,
      limit,
    });
  }
}
