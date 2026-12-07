import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { ProductsModule } from '../products/products.module';
import { ShippingModule } from '../shipping/shipping.module';
import { UsersModule } from '../users/users.module';
import { AdminOrdersController } from './admin-orders.controller';
import { AdminOrdersService } from './admin-orders.service';
import { OrderCodeService } from './order-code.service';
import { OrderExpirationService } from './order-expiration.service';
import { OrderItemsService } from './order-items.service';
import { OrderReconciliationService } from './order-reconciliation.service';
import { OrderShippingQuoteService } from './order-shipping-quote.service';
import { OrdersService } from './orders.service';
import { Order, OrderSchema } from './schemas/order.schema';

@Module({
  imports: [
    MongooseModule.forFeature([{ name: Order.name, schema: OrderSchema }]),
    ProductsModule,
    ShippingModule,
    UsersModule,
  ],
  controllers: [AdminOrdersController],
  providers: [
    OrdersService,
    AdminOrdersService,
    OrderShippingQuoteService,
    OrderItemsService,
    OrderCodeService,
    OrderReconciliationService,
    OrderExpirationService,
  ],
  // payments dùng OrdersService (tạo đơn / trạng thái) và OrderReconciliationService (webhook).
  exports: [OrdersService, OrderReconciliationService],
})
export class OrdersModule {}
