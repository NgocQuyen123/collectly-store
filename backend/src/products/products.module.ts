import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { BrandsModule } from '../brands/brands.module';
import { CategoriesModule } from '../categories/categories.module';
import { CloudinaryModule } from '../common/cloudinary/cloudinary.module';
import { UsersModule } from '../users/users.module';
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
  ],
  controllers: [ProductsController, AdminProductsController],
  providers: [ProductsService, ProductCatalogService, ProductStockService],
  exports: [ProductsService, ProductCatalogService, ProductStockService],
})
export class ProductsModule {}
