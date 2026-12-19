import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { CurrentUser } from '../common/auth/current-user.decorator';
import type { TokenPayload } from '../common/auth/jwt';
import { StaffAccess } from '../common/auth/permissions';
import { AdminOrdersService } from './admin-orders.service';
import {
  AdminCancelOrderDto,
  AdminOrdersQueryDto,
  ChangeStatusDto,
  CreateWaybillDto,
  OrderIdsDto,
  OrderNoteDto,
  ShippingStatusDto,
} from './dto/admin-order.dto';
import { OrderFulfillmentService } from './order-fulfillment.service';
import { OrderWaybillService } from './order-waybill.service';

@Controller('admin/orders')
@StaffAccess('orders')
export class AdminOrdersController {
  constructor(
    private readonly adminOrders: AdminOrdersService,
    private readonly fulfillment: OrderFulfillmentService,
    private readonly waybills: OrderWaybillService,
  ) {}

  @Get()
  list(@Query() query: AdminOrdersQueryDto) {
    return this.adminOrders.list(query);
  }

  @Post('waybills/bulk')
  createWaybills(@Body() dto: OrderIdsDto, @CurrentUser() user: TokenPayload) {
    return this.waybills.createMany(dto.ids, user.sub);
  }

  @Post('waybills/print')
  printWaybills(@Body() dto: OrderIdsDto) {
    return this.waybills.print(dto.ids);
  }

  @Get(':id')
  detail(@Param('id') id: string) {
    return this.adminOrders.detail(id);
  }

  @Patch(':id/confirm')
  confirm(@Param('id') id: string, @CurrentUser() user: TokenPayload) {
    return this.fulfillment.confirm(id, user.sub);
  }

  @Patch(':id/status')
  changeStatus(
    @Param('id') id: string,
    @Body() dto: ChangeStatusDto,
    @CurrentUser() user: TokenPayload,
  ) {
    return this.fulfillment.changeStatus(id, dto, user.sub);
  }

  @Patch(':id/cancel')
  cancel(
    @Param('id') id: string,
    @Body() dto: AdminCancelOrderDto,
    @CurrentUser() user: TokenPayload,
  ) {
    return this.fulfillment.cancel(id, dto, user.sub);
  }

  @Get(':id/waybill-draft')
  waybillDraft(@Param('id') id: string) {
    return this.waybills.draft(id);
  }

  @Post(':id/waybill')
  createWaybill(
    @Param('id') id: string,
    @Body() dto: CreateWaybillDto,
    @CurrentUser() user: TokenPayload,
  ) {
    return this.waybills.create(id, dto, user.sub);
  }

  @Delete(':id/waybill')
  cancelWaybill(
    @Param('id') id: string,
    @Query() dto: OrderNoteDto,
    @CurrentUser() user: TokenPayload,
  ) {
    return this.waybills.cancel(id, dto.note, user.sub);
  }

  @Patch(':id/shipping-status')
  updateShippingStatus(
    @Param('id') id: string,
    @Body() dto: ShippingStatusDto,
    @CurrentUser() user: TokenPayload,
  ) {
    return this.fulfillment.updateShippingStatus(id, dto, user.sub);
  }

  @Patch(':id/return-received')
  returnReceived(
    @Param('id') id: string,
    @Body() dto: OrderNoteDto,
    @CurrentUser() user: TokenPayload,
  ) {
    return this.fulfillment.markReturnReceived(id, dto.note, user.sub);
  }
}
