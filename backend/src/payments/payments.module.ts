import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { UsersModule } from '../users/users.module';
import { Product, ProductSchema } from '../products/schemas/product.schema';
import { PaymentsController } from './payments.controller';
import { AdminOrdersController } from './admin-orders.controller';
import { PaymentsService } from './payments.service';
import { Order, OrderSchema } from './schemas/order.schema';
import { WebhookLog, WebhookLogSchema } from './schemas/webhook-log.schema';

@Module({
  imports: [
    UsersModule,
    MongooseModule.forFeature([
      { name: Product.name, schema: ProductSchema },
      { name: Order.name, schema: OrderSchema },
      { name: WebhookLog.name, schema: WebhookLogSchema },
    ]),
  ],
  controllers: [PaymentsController, AdminOrdersController],
  providers: [PaymentsService],
})
export class PaymentsModule {}
