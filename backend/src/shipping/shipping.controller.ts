import { Body, Controller, HttpCode, HttpStatus, Post } from '@nestjs/common';
import { CalculateShippingPriceByIdsDto } from './dto/calculate-shipping-price-by-ids.dto';
import { CalculateShippingPriceDto } from './dto/calculate-shipping-price.dto';
import { ShippingService } from './shipping.service';

@Controller('shipping')
export class ShippingController {
  constructor(private readonly shipping: ShippingService) {}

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
