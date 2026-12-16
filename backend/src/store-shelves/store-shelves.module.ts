import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { CategoriesModule } from '../categories/categories.module';
import { ProductsModule } from '../products/products.module';
import { UsersModule } from '../users/users.module';
import {
  AdminStoreShelvesController,
  StoreShelvesController,
} from './store-shelves.controller';
import { CategoryStoreService } from './category-store.service';
import { StoreShelvesService } from './store-shelves.service';
import { StoreShelf, StoreShelfSchema } from './schemas/store-shelf.schema';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: StoreShelf.name, schema: StoreShelfSchema },
    ]),
    ProductsModule,
    CategoriesModule,
    UsersModule,
  ],
  controllers: [StoreShelvesController, AdminStoreShelvesController],
  providers: [StoreShelvesService, CategoryStoreService],
})
export class StoreShelvesModule {}
