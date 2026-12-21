import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { LocationsModule } from '../locations/locations.module';
import { UsersModule } from '../users/users.module';
import {
  AdminShippingRulesController,
  AdminShippingSettingsController,
} from './admin-shipping.controller';
import { ShipmentsService } from './shipments.service';
import {
  ShippingRule,
  ShippingRuleSchema,
} from './schemas/shipping-rule.schema';
import {
  ShippingSetting,
  ShippingSettingSchema,
} from './schemas/shipping-setting.schema';
import { ShippingRulesService } from './shipping-rules.service';
import { ShippingSettingsService } from './shipping-settings.service';
import { ShippingController } from './shipping.controller';
import { ShippingService } from './shipping.service';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: ShippingSetting.name, schema: ShippingSettingSchema },
      { name: ShippingRule.name, schema: ShippingRuleSchema },
    ]),
    LocationsModule,
    UsersModule,
  ],
  controllers: [
    ShippingController,
    AdminShippingSettingsController,
    AdminShippingRulesController,
  ],
  providers: [
    ShippingService,
    ShippingSettingsService,
    ShippingRulesService,
    ShipmentsService,
  ],
  exports: [
    ShippingService,
    ShippingSettingsService,
    ShippingRulesService,
    ShipmentsService,
  ],
})
export class ShippingModule {}
