import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { OrdersModule } from '../orders/orders.module';
import { UsersModule } from '../users/users.module';
import { PaymentsController } from './payments.controller';
import { PaymentsService } from './payments.service';
import { WebhookLog, WebhookLogSchema } from './schemas/webhook-log.schema';
import { SepayWebhookService } from './sepay-webhook.service';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: WebhookLog.name, schema: WebhookLogSchema },
    ]),
    OrdersModule,
    UsersModule,
  ],
  controllers: [PaymentsController],
  providers: [PaymentsService, SepayWebhookService],
})
export class PaymentsModule {}
