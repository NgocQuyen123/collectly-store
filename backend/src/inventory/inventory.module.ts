import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { NotificationsModule } from '../notifications/notifications.module';
import { ProductsModule } from '../products/products.module';
import { SettingsModule } from '../settings/settings.module';
import { UsersModule } from '../users/users.module';
import { InventoryCostService } from './inventory-cost.service';
import { InventoryController } from './inventory.controller';
import { InventoryService } from './inventory.service';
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
    ]),
    ProductsModule,
    UsersModule,
    SettingsModule,
    NotificationsModule,
  ],
  controllers: [InventoryController],
  providers: [InventoryService, InventoryCostService],
  exports: [InventoryService],
})
export class InventoryModule {}
