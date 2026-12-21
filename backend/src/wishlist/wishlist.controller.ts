import {
  Controller,
  Delete,
  Get,
  Param,
  Post,
  UseGuards,
} from '@nestjs/common';
import { CurrentUser } from '../common/auth/current-user.decorator';
import { JwtAuthGuard } from '../common/auth/jwt-auth.guard';
import type { TokenPayload } from '../common/auth/jwt';
import { WishlistService } from './wishlist.service';

@Controller('wishlist')
@UseGuards(JwtAuthGuard)
export class WishlistController {
  constructor(private readonly wishlist: WishlistService) {}

  @Get()
  list(@CurrentUser() user: TokenPayload) {
    return this.wishlist.list(user.sub);
  }

  @Get('ids')
  ids(@CurrentUser() user: TokenPayload) {
    return this.wishlist.ids(user.sub);
  }

  @Post(':productId')
  toggle(
    @Param('productId') productId: string,
    @CurrentUser() user: TokenPayload,
  ) {
    return this.wishlist.toggle(user.sub, productId);
  }

  @Delete(':productId')
  remove(
    @Param('productId') productId: string,
    @CurrentUser() user: TokenPayload,
  ) {
    return this.wishlist.remove(user.sub, productId);
  }
}
