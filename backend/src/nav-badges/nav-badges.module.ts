import { Module } from '@nestjs/common';
import { ChatModule } from '../chat/chat.module';
import { InventoryModule } from '../inventory/inventory.module';
import { OrdersModule } from '../orders/orders.module';
import { PaymentsModule } from '../payments/payments.module';
import { RefundsModule } from '../refunds/refunds.module';
import { ReturnsModule } from '../returns/returns.module';
import { ReviewsModule } from '../reviews/reviews.module';
import { UsersModule } from '../users/users.module';
import { NavBadgesController } from './nav-badges.controller';
import { NavBadgesService } from './nav-badges.service';

@Module({
  imports: [
    UsersModule,
    OrdersModule,
    ReturnsModule,
    InventoryModule,
    ChatModule,
    ReviewsModule,
    PaymentsModule,
    RefundsModule,
  ],
  controllers: [NavBadgesController],
  providers: [NavBadgesService],
})
export class NavBadgesModule {}
