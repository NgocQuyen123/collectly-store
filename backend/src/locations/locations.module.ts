import { Module } from '@nestjs/common';
import { LocationsController } from './locations.controller';
import { LocationsService } from './locations.service';
import { ViettelPostClient } from './viettelpost.client';

@Module({
  controllers: [LocationsController],
  providers: [ViettelPostClient, LocationsService],
  exports: [ViettelPostClient, LocationsService],
})
export class LocationsModule {}
