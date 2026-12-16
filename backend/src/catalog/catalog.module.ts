import { Module } from '@nestjs/common';
import { BrandsModule } from '../brands/brands.module';
import { CategoriesModule } from '../categories/categories.module';
import { OrdersModule } from '../orders/orders.module';
import { ProductsModule } from '../products/products.module';
import { UsersModule } from '../users/users.module';
import { CatalogDeletionService } from './catalog-deletion.service';
import { CatalogController } from './catalog.controller';

@Module({
  imports: [
    CategoriesModule,
    BrandsModule,
    ProductsModule,
    OrdersModule,
    UsersModule,
  ],
  controllers: [CatalogController],
  providers: [CatalogDeletionService],
})
export class CatalogModule {}
