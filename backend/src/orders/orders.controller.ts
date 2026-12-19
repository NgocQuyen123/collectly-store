import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { CurrentUser } from '../common/auth/current-user.decorator';
import { JwtAuthGuard } from '../common/auth/jwt-auth.guard';
import type { TokenPayload } from '../common/auth/jwt';
import { CustomerOrdersService } from './customer-orders.service';
import {
  CancelOrderDto,
  CustomerOrdersQueryDto,
} from './dto/customer-order.dto';
import { CustomerEditOrderDto } from './dto/order-edit.dto';
import { QuoteOrderDto } from './dto/order-input.dto';
import { OrderEditingService } from './order-editing.service';
import { OrderTrackingService } from './order-tracking.service';
import { OrdersService } from './orders.service';
import type { ViettelPostWebhookPayload } from './viettelpost-webhook-payload';

@Controller('orders')
@UseGuards(JwtAuthGuard)
export class OrdersController {
  constructor(
    private readonly orders: OrdersService,
    private readonly customerOrders: CustomerOrdersService,
    private readonly editing: OrderEditingService,
  ) {}

  @Post('quote')
  @HttpCode(HttpStatus.OK)
  quote(@Body() dto: QuoteOrderDto, @CurrentUser() user: TokenPayload) {
    return this.orders.quote(dto, user.sub);
  }

  @Get('me')
  listMine(
    @Query() query: CustomerOrdersQueryDto,
    @CurrentUser() user: TokenPayload,
  ) {
    return this.customerOrders.list(user.sub, query);
  }

  @Get('me/:id')
  detail(@Param('id') id: string, @CurrentUser() user: TokenPayload) {
    return this.customerOrders.detail(user.sub, id);
  }

  @Post('me/:id/reorder')
  @HttpCode(HttpStatus.OK)
  reorder(@Param('id') id: string, @CurrentUser() user: TokenPayload) {
    return this.customerOrders.reorder(user.sub, id);
  }

  @Post('me/:id/edit/preview')
  @HttpCode(HttpStatus.OK)
  previewEdit(
    @Param('id') id: string,
    @Body() dto: CustomerEditOrderDto,
    @CurrentUser() user: TokenPayload,
  ) {
    return this.editing.previewByCustomer(id, user.sub, dto);
  }

  @Patch('me/:id')
  edit(
    @Param('id') id: string,
    @Body() dto: CustomerEditOrderDto,
    @CurrentUser() user: TokenPayload,
  ) {
    return this.editing.editByCustomer(id, user.sub, dto);
  }

  @Post('me/:id/cancel')
  @HttpCode(HttpStatus.OK)
  cancel(
    @Param('id') id: string,
    @Body() dto: CancelOrderDto,
    @CurrentUser() user: TokenPayload,
  ) {
    return this.customerOrders.cancel(user.sub, id, dto);
  }
}

/** Webhook hành trình ViettelPost (UC29); xác thực bằng TOKEN trong body. */
@Controller('viettelpost-webhook')
export class ViettelPostWebhookController {
  constructor(private readonly tracking: OrderTrackingService) {}

  @Post()
  @HttpCode(HttpStatus.OK)
  receive(@Body() payload: ViettelPostWebhookPayload) {
    return this.tracking.handleWebhook(payload);
  }
}
