import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { UsersModule } from '../users/users.module';
import {
  StoreProfile,
  StoreProfileSchema,
} from './schemas/store-profile.schema';
import {
  AdminStoreProfileController,
  StoreProfileController,
} from './store-profile.controller';
import { StoreProfileService } from './store-profile.service';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: StoreProfile.name, schema: StoreProfileSchema },
    ]),
    UsersModule,
  ],
  controllers: [StoreProfileController, AdminStoreProfileController],
  providers: [StoreProfileService],
  exports: [StoreProfileService],
})
export class StoreProfileModule {}
