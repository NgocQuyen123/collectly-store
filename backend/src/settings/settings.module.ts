import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { UsersModule } from '../users/users.module';
import {
  StoreSettingsRecord,
  StoreSettingsSchema,
} from './schemas/store-settings.schema';
import { StoreSettingsController } from './store-settings.controller';
import { StoreSettingsService } from './store-settings.service';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: StoreSettingsRecord.name, schema: StoreSettingsSchema },
    ]),
    UsersModule,
  ],
  controllers: [StoreSettingsController],
  providers: [StoreSettingsService],
  exports: [StoreSettingsService],
})
export class SettingsModule {}
