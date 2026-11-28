import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { Product, ProductSchema } from './schemas/product.schema';
import { Category, CategorySchema } from '../categories/schemas/category.schema';
import { ProductsController } from './products.controller';
import { ProductsService } from './products.service';
import { JwtAuthGuard } from '../common/auth/jwt-auth.guard';
import { AdminGuard } from '../common/auth/admin.guard';
import { UsersModule } from '../users/users.module';

@Module({
  imports: [
    UsersModule,
    MongooseModule.forFeature([
      { name: Product.name, schema: ProductSchema },
      { name: Category.name, schema: CategorySchema },
    ]),
    UsersModule,
  ],
  controllers: [ProductsController],
  providers: [ProductsService, JwtAuthGuard, AdminGuard],
  exports: [ProductsService],
})
export class ProductsModule { }
