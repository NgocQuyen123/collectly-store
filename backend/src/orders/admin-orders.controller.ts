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
  BulkCancelOrdersDto,
  ChangeStatusDto,
  CreateWaybillDto,
  OrderIdsDto,
  OrderNoteDto,
  ShippingStatusDto,
} from './dto/admin-order.dto';
import {
  CreateManualOrderDto,
  ManualOrderQuoteDto,
  ManualSearchDto,
} from './dto/manual-order.dto';
import { AdminEditOrderDto } from './dto/order-edit.dto';
import { OrderBulkService } from './order-bulk.service';
import { OrderEditingService } from './order-editing.service';
import { OrderFulfillmentService } from './order-fulfillment.service';
import { OrderManualService } from './order-manual.service';
import { OrderWaybillService } from './order-waybill.service';

@Controller('admin/orders')
@StaffAccess('orders')
export class AdminOrdersController {
  constructor(
    private readonly adminOrders: AdminOrdersService,
    private readonly fulfillment: OrderFulfillmentService,
    private readonly bulk: OrderBulkService,
    private readonly waybills: OrderWaybillService,
    private readonly manual: OrderManualService,
    private readonly editing: OrderEditingService,
  ) {}

  @Get()
  list(@Query() query: AdminOrdersQueryDto) {
    return this.adminOrders.list(query);
  }

  @Get('actionable-count')
  actionableCount() {
    return this.adminOrders.countActionable();
  }

  @Get('manual/customers')
  searchCustomers(@Query() query: ManualSearchDto) {
    return this.manual.searchCustomers(query.search ?? '');
  }

  @Get('manual/products')
  searchProducts(@Query() query: ManualSearchDto) {
    return this.manual.searchProducts(query.search ?? '');
  }

  @Post('manual/quote')
  quoteManual(
    @Body() dto: ManualOrderQuoteDto,
    @CurrentUser() user: TokenPayload,
  ) {
    return this.manual.quote(dto, user.sub);
  }

  @Post('manual')
  createManual(
    @Body() dto: CreateManualOrderDto,
    @CurrentUser() user: TokenPayload,
  ) {
    return this.manual.create(dto, user.sub);
  }

  @Post('bulk/confirm')
  bulkConfirm(@Body() dto: OrderIdsDto, @CurrentUser() user: TokenPayload) {
    return this.bulk.confirmMany(dto.ids, user.sub);
  }

  @Post('bulk/cancel')
  bulkCancel(
    @Body() dto: BulkCancelOrdersDto,
    @CurrentUser() user: TokenPayload,
  ) {
    return this.bulk.cancelMany(dto.ids, dto.reason, user.sub);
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

  @Post(':id/edit/preview')
  previewEdit(@Param('id') id: string, @Body() dto: AdminEditOrderDto) {
    return this.editing.previewByAdmin(id, dto);
  }

  @Patch(':id/edit')
  edit(
    @Param('id') id: string,
    @Body() dto: AdminEditOrderDto,
    @CurrentUser() user: TokenPayload,
  ) {
    return this.editing.editByAdmin(id, dto, user.sub);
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
