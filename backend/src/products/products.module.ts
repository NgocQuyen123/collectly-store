import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { BrandsModule } from '../brands/brands.module';
import { CategoriesModule } from '../categories/categories.module';
import { CloudinaryModule } from '../common/cloudinary/cloudinary.module';
import { SettingsModule } from '../settings/settings.module';
import { UsersModule } from '../users/users.module';
import { ProductAdminService } from './product-admin.service';
import { ProductCatalogService } from './product-catalog.service';
import { ProductStockService } from './product-stock.service';
import {
  AdminProductsController,
  ProductsController,
} from './products.controller';
import { ProductsService } from './products.service';
import { Product, ProductSchema } from './schemas/product.schema';

@Module({
  imports: [
    MongooseModule.forFeature([{ name: Product.name, schema: ProductSchema }]),
    CategoriesModule,
    BrandsModule,
    CloudinaryModule,
    UsersModule,
    SettingsModule,
  ],
  controllers: [ProductsController, AdminProductsController],
  providers: [
    ProductsService,
    ProductCatalogService,
    ProductStockService,
    ProductAdminService,
  ],
  exports: [
    ProductsService,
    ProductCatalogService,
    ProductStockService,
    ProductAdminService,
  ],
})
export class ProductsModule {}
