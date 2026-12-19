import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { InvoicesModule } from '../invoices/invoices.module';
import { NotificationsModule } from '../notifications/notifications.module';
import { OrdersModule } from '../orders/orders.module';
import { RefundsModule } from '../refunds/refunds.module';
import { UsersModule } from '../users/users.module';
import { AdminPaymentsController } from './admin-payments.controller';
import { PaymentSettingsController } from './payment-settings.controller';
import { PaymentSettingsService } from './payment-settings.service';
import {
  PaymentSetting,
  PaymentSettingSchema,
} from './schemas/payment-setting.schema';
import { PaymentMatchingService } from './payment-matching.service';
import { PaymentTransactionsService } from './payment-transactions.service';
import { PaymentsController } from './payments.controller';
import { PaymentsService } from './payments.service';
import { WebhookLog, WebhookLogSchema } from './schemas/webhook-log.schema';
import { SepayWebhookService } from './sepay-webhook.service';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: WebhookLog.name, schema: WebhookLogSchema },
      { name: PaymentSetting.name, schema: PaymentSettingSchema },
    ]),
    OrdersModule,
    UsersModule,
    RefundsModule,
    NotificationsModule,
    InvoicesModule,
  ],
  controllers: [
    PaymentsController,
    AdminPaymentsController,
    PaymentSettingsController,
  ],
  providers: [
    PaymentsService,
    PaymentSettingsService,
    SepayWebhookService,
    PaymentMatchingService,
    PaymentTransactionsService,
  ],
  // reports dùng để xuất báo cáo giao dịch.
  exports: [PaymentTransactionsService],
})
export class PaymentsModule {}
