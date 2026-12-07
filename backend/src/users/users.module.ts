import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { JwtAuthGuard } from '../common/auth/jwt-auth.guard';
import { AdminGuard } from '../common/auth/admin.guard';
import { User, UserSchema } from './schemas/user.schema';
import { UsersController } from './users.controller';
import { UsersService } from './users.service';

@Module({
  imports: [
    MongooseModule.forFeature([{ name: User.name, schema: UserSchema }]),
  ],
  controllers: [UsersController],
  providers: [UsersService, JwtAuthGuard, AdminGuard],
  exports: [UsersService, JwtAuthGuard, AdminGuard],
})
export class UsersModule {}
