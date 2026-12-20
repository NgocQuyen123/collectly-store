import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { NotificationsModule } from '../notifications/notifications.module';
import { ProductsModule } from '../products/products.module';
import { SettingsModule } from '../settings/settings.module';
import { UsersModule } from '../users/users.module';
import { LowStockDigestService } from './low-stock-digest.service';
import { InventoryCostService } from './inventory-cost.service';
import { InventoryController } from './inventory.controller';
import { InventoryService } from './inventory.service';
import {
  InventoryAlertState,
  InventoryAlertStateSchema,
} from './schemas/inventory-alert-state.schema';
import {
  InventoryCost,
  InventoryCostSchema,
} from './schemas/inventory-cost.schema';
import {
  InventoryLog,
  InventoryLogSchema,
} from './schemas/inventory-log.schema';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: InventoryLog.name, schema: InventoryLogSchema },
      { name: InventoryCost.name, schema: InventoryCostSchema },
      { name: InventoryAlertState.name, schema: InventoryAlertStateSchema },
    ]),
    ProductsModule,
    UsersModule,
    SettingsModule,
    NotificationsModule,
  ],
  controllers: [InventoryController],
  providers: [InventoryService, InventoryCostService, LowStockDigestService],
  exports: [InventoryService],
})
export class InventoryModule {}
