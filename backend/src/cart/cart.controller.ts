import {
  Body,
  Controller,
  Delete,
  Get,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { CurrentUser } from '../common/auth/current-user.decorator';
import { JwtAuthGuard } from '../common/auth/jwt-auth.guard';
import type { TokenPayload } from '../common/auth/jwt';
import { CartService } from './cart.service';
import { CartCouponDto, CartItemDto, RemoveCartItemDto } from './dto/cart.dto';

@Controller('cart')
@UseGuards(JwtAuthGuard)
export class CartController {
  constructor(private readonly cart: CartService) {}

  @Get()
  get(@CurrentUser() user: TokenPayload) {
    return this.cart.get(user.sub);
  }

  @Post('items')
  addItem(@CurrentUser() user: TokenPayload, @Body() dto: CartItemDto) {
    return this.cart.addItem(user.sub, dto);
  }

  @Patch('items')
  updateItem(@CurrentUser() user: TokenPayload, @Body() dto: CartItemDto) {
    return this.cart.updateItem(user.sub, dto);
  }

  @Delete('items')
  removeItem(
    @CurrentUser() user: TokenPayload,
    @Body() dto: RemoveCartItemDto,
  ) {
    return this.cart.removeItem(user.sub, dto);
  }

  @Post('coupon')
  applyCoupon(@CurrentUser() user: TokenPayload, @Body() dto: CartCouponDto) {
    return this.cart.applyCoupon(user.sub, dto.code);
  }

  @Delete('coupon')
  removeCoupon(@CurrentUser() user: TokenPayload) {
    return this.cart.removeCoupon(user.sub);
  }
}
