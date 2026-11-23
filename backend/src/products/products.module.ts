import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { Product, ProductSchema } from './schemas/product.schema';
import { ProductsController } from './products.controller';
import { ProductsService } from './products.service';
import { JwtAuthGuard } from '../common/auth/jwt-auth.guard';
import { AdminGuard } from '../common/auth/admin.guard';
import { UsersModule } from '../users/users.module';

@Module({ imports: [MongooseModule.forFeature([{ name: Product.name, schema: ProductSchema }]), UsersModule], controllers: [ProductsController], providers: [ProductsService, JwtAuthGuard], exports: [ProductsService] })
export class ProductsModule {}
