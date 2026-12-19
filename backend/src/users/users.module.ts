import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { AdminGuard } from '../common/auth/admin.guard';
import { JwtAuthGuard } from '../common/auth/jwt-auth.guard';
import { PermissionsGuard } from '../common/auth/permissions.guard';
import { CloudinaryModule } from '../common/cloudinary/cloudinary.module';
import { AdminUsersController } from './admin-users.controller';
import { AdminUsersService } from './admin-users.service';
import { CustomerAccountsService } from './customer-accounts.service';
import { User, UserSchema } from './schemas/user.schema';
import { UserAddressesService } from './user-addresses.service';
import { UsersController } from './users.controller';
import { UsersService } from './users.service';

@Module({
  imports: [
    MongooseModule.forFeature([{ name: User.name, schema: UserSchema }]),
    CloudinaryModule,
  ],
  controllers: [UsersController, AdminUsersController],
  providers: [
    UsersService,
    UserAddressesService,
    AdminUsersService,
    CustomerAccountsService,
    JwtAuthGuard,
    AdminGuard,
    PermissionsGuard,
  ],
  // Guard được export để mọi module có route bảo vệ dùng chung.
  exports: [
    UsersService,
    UserAddressesService,
    CustomerAccountsService,
    JwtAuthGuard,
    AdminGuard,
    PermissionsGuard,
  ],
})
export class UsersModule {}
