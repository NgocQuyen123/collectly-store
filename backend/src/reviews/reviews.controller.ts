import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { CurrentUser } from '../common/auth/current-user.decorator';
import { JwtAuthGuard } from '../common/auth/jwt-auth.guard';
import type { TokenPayload } from '../common/auth/jwt';
import { StaffAccess } from '../common/auth/permissions';
import {
  AdminReviewsQueryDto,
  ProductReviewsQueryDto,
  ReviewReplyDto,
  ReviewVisibilityDto,
  UpsertReviewDto,
} from './dto/review.dto';
import { ReviewsService } from './reviews.service';

@Controller()
export class ReviewsController {
  constructor(private readonly reviews: ReviewsService) {}

  @Get('products/:productId/reviews')
  listForProduct(
    @Param('productId') productId: string,
    @Query() query: ProductReviewsQueryDto,
  ) {
    return this.reviews.listForProduct(productId, query);
  }

  @Get('reviews/eligibility/:productId')
  @UseGuards(JwtAuthGuard)
  eligibility(
    @Param('productId') productId: string,
    @CurrentUser() user: TokenPayload,
  ) {
    return this.reviews.eligibility(user.sub, productId);
  }

  @Post('reviews')
  @UseGuards(JwtAuthGuard)
  upsert(@Body() dto: UpsertReviewDto, @CurrentUser() user: TokenPayload) {
    return this.reviews.upsert(user.sub, dto);
  }
}

@Controller('admin/reviews')
@StaffAccess('reviews')
export class AdminReviewsController {
  constructor(private readonly reviews: ReviewsService) {}

  @Get()
  list(@Query() query: AdminReviewsQueryDto) {
    return this.reviews.listForAdmin(query);
  }

  @Patch(':id/visibility')
  setVisibility(@Param('id') id: string, @Body() dto: ReviewVisibilityDto) {
    return this.reviews.setHidden(id, dto.hidden);
  }

  @Patch(':id/reply')
  reply(
    @Param('id') id: string,
    @Body() dto: ReviewReplyDto,
    @CurrentUser() user: TokenPayload,
  ) {
    return this.reviews.reply(id, dto, user.sub);
  }
}
