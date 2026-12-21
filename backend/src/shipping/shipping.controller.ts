import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Post,
  Query,
} from '@nestjs/common';
import { CalculateShippingPriceByIdsDto } from './dto/calculate-shipping-price-by-ids.dto';
import { CalculateShippingPriceDto } from './dto/calculate-shipping-price.dto';
import { FreeShippingCheckDto } from './dto/shipping-admin.dto';
import { ShippingRulesService } from './shipping-rules.service';
import { ShippingService } from './shipping.service';

@Controller('shipping')
export class ShippingController {
  constructor(
    private readonly shipping: ShippingService,
    private readonly rules: ShippingRulesService,
  ) {}

  /** Địa chỉ có thuộc chương trình miễn phí vận chuyển không (UC11 bước 4). */
  @Get('free-shipping/check')
  checkFreeShipping(@Query() query: FreeShippingCheckDto) {
    return this.rules.check(query.provinceId, query.wardId, query.subtotal);
  }

  @Post('prices')
  @HttpCode(HttpStatus.OK)
  calculatePrices(@Body() dto: CalculateShippingPriceDto) {
    return this.shipping.calculatePrices(dto);
  }

  @Post('price')
  @HttpCode(HttpStatus.OK)
  calculatePriceByIds(@Body() dto: CalculateShippingPriceByIdsDto) {
    return this.shipping.calculatePriceByIds(dto);
  }
}
