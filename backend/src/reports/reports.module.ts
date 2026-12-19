import { Module } from '@nestjs/common';
import { OrdersModule } from '../orders/orders.module';
import { PaymentsModule } from '../payments/payments.module';
import { ProductsModule } from '../products/products.module';
import { UsersModule } from '../users/users.module';
import { StoreProfileModule } from '../store-profile/store-profile.module';
import { ReportsController } from './reports.controller';
import { RevenueReportService } from './revenue-report.service';
import { ReportsService } from './reports.service';

@Module({
  imports: [
    OrdersModule,
    PaymentsModule,
    ProductsModule,
    UsersModule,
    StoreProfileModule,
  ],
  controllers: [ReportsController],
  providers: [ReportsService, RevenueReportService],
})
export class ReportsModule {}
