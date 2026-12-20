import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { CloudinaryModule } from '../common/cloudinary/cloudinary.module';
import { InventoryModule } from '../inventory/inventory.module';
import { NotificationsModule } from '../notifications/notifications.module';
import { OrdersModule } from '../orders/orders.module';
import { RefundsModule } from '../refunds/refunds.module';
import { UsersModule } from '../users/users.module';
import {
  AdminReturnsController,
  ReturnsController,
} from './returns.controller';
import { ReturnsService } from './returns.service';
import { ReturnRefundService } from './return-refund.service';
import { ReturnSubmissionService } from './return-submission.service';
import {
  ReturnRequest,
  ReturnRequestSchema,
} from './schemas/return-request.schema';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: ReturnRequest.name, schema: ReturnRequestSchema },
    ]),
    OrdersModule,
    CloudinaryModule,
    InventoryModule,
    RefundsModule,
    NotificationsModule,
    UsersModule,
  ],
  controllers: [ReturnsController, AdminReturnsController],
  providers: [ReturnsService, ReturnRefundService, ReturnSubmissionService],
  exports: [ReturnsService],
})
export class ReturnsModule {}
