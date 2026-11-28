import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { Category, CategorySchema } from './schemas/category.schema';
import { CategoriesController } from './categories.controller';
import { CategoriesService } from './categories.service';
import { JwtAuthGuard } from '../common/auth/jwt-auth.guard';
import { AdminGuard } from '../common/auth/admin.guard';
import { UsersModule } from '../users/users.module';

@Module({ imports: [MongooseModule.forFeature([{ name: Category.name, schema: CategorySchema }]), UsersModule], controllers: [CategoriesController], providers: [CategoriesService, JwtAuthGuard], exports: [CategoriesService] })
export class CategoriesModule {}
