import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { CartModule } from '../cart/cart.module';
import { CouponsModule } from '../coupons/coupons.module';
import { InventoryModule } from '../inventory/inventory.module';
import { NotificationsModule } from '../notifications/notifications.module';
import { ProductsModule } from '../products/products.module';
import { RefundsModule } from '../refunds/refunds.module';
import { SettingsModule } from '../settings/settings.module';
import { ShippingModule } from '../shipping/shipping.module';
import { UsersModule } from '../users/users.module';
import { AdminOrdersController } from './admin-orders.controller';
import { AdminOrdersService } from './admin-orders.service';
import { AdminOrderRefundsController } from './admin-order-refunds.controller';
import { AdminCodController } from './admin-cod.controller';
import { CodReconciliationService } from './cod-reconciliation.service';
import { CustomerOrdersService } from './customer-orders.service';
import { OrderAnalyticsService } from './order-analytics.service';
import { OrderCancellationService } from './order-cancellation.service';
import { OrderCodeService } from './order-code.service';
import { OrderExpirationService } from './order-expiration.service';
import { OrderBulkService } from './order-bulk.service';
import { OrderDeletionService } from './order-deletion.service';
import { OrderEditPlannerService } from './order-edit-planner.service';
import { OrderEditingService } from './order-editing.service';
import { OrderRefundsService } from './order-refunds.service';
import { OrderFulfillmentService } from './order-fulfillment.service';
import { OrderItemsService } from './order-items.service';
import { OrderLookupService } from './order-lookup.service';
import { OrderManualService } from './order-manual.service';
import { OrderNotifierService } from './order-notifier.service';
import { OrderPricingService } from './order-pricing.service';
import { OrderReconciliationService } from './order-reconciliation.service';
import { OrderShippingQuoteService } from './order-shipping-quote.service';
import { OrderTrackingService } from './order-tracking.service';
import { OrderTransitionsService } from './order-transitions.service';
import { OrderWaybillExportService } from './order-waybill-export.service';
import { OrderWaybillService } from './order-waybill.service';
import {
  OrdersController,
  ViettelPostWebhookController,
} from './orders.controller';
import { OrdersService } from './orders.service';
import { OrderPaymentService } from './order-payment.service';
import { Order, OrderSchema } from './schemas/order.schema';

@Module({
  imports: [
    MongooseModule.forFeature([{ name: Order.name, schema: OrderSchema }]),
    ProductsModule,
    ShippingModule,
    UsersModule,
    InventoryModule,
    CouponsModule,
    CartModule,
    NotificationsModule,
    RefundsModule,
    SettingsModule,
  ],
  controllers: [
    OrdersController,
    ViettelPostWebhookController,
    AdminOrdersController,
    AdminCodController,
    AdminOrderRefundsController,
  ],
  providers: [
    OrdersService,
    CustomerOrdersService,
    AdminOrdersService,
    CodReconciliationService,
    OrderPricingService,
    OrderShippingQuoteService,
    OrderItemsService,
    OrderCodeService,
    OrderNotifierService,
    OrderPaymentService,
    OrderTransitionsService,
    OrderCancellationService,
    OrderFulfillmentService,
    OrderBulkService,
    OrderDeletionService,
    OrderEditPlannerService,
    OrderEditingService,
    OrderManualService,
    OrderRefundsService,
    OrderWaybillService,
    OrderWaybillExportService,
    OrderTrackingService,
    OrderReconciliationService,
    OrderExpirationService,
    OrderLookupService,
    OrderAnalyticsService,
  ],
  // payments: OrdersService + OrderReconciliationService; reviews/returns/chat/campaigns: OrderLookupService; reports: OrderAnalyticsService.
  exports: [
    OrdersService,
    OrderReconciliationService,
    OrderLookupService,
    OrderAnalyticsService,
    AdminOrdersService,
    CodReconciliationService,
  ],
})
export class OrdersModule {}
