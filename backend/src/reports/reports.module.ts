import { Module } from '@nestjs/common';
import { OrdersModule } from '../orders/orders.module';
import { PaymentsModule } from '../payments/payments.module';
import { ProductsModule } from '../products/products.module';
import { SettingsModule } from '../settings/settings.module';
import { UsersModule } from '../users/users.module';
import { StoreProfileModule } from '../store-profile/store-profile.module';
import { CustomerExportController } from './customer-export.controller';
import { CustomerExportService } from './customer-export.service';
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
    SettingsModule,
  ],
  controllers: [ReportsController, CustomerExportController],
  providers: [ReportsService, RevenueReportService, CustomerExportService],
})
export class ReportsModule {}
