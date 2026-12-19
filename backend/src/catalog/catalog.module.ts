import { Module } from '@nestjs/common';
import { BrandsModule } from '../brands/brands.module';
import { CategoriesModule } from '../categories/categories.module';
import { InventoryModule } from '../inventory/inventory.module';
import { OrdersModule } from '../orders/orders.module';
import { ProductsModule } from '../products/products.module';
import { UsersModule } from '../users/users.module';
import { CatalogDeletionService } from './catalog-deletion.service';
import { CatalogTransferService } from './catalog-transfer.service';
import { CatalogController } from './catalog.controller';

@Module({
  imports: [
    CategoriesModule,
    BrandsModule,
    ProductsModule,
    OrdersModule,
    InventoryModule,
    UsersModule,
  ],
  controllers: [CatalogController],
  providers: [CatalogDeletionService, CatalogTransferService],
})
export class CatalogModule {}
