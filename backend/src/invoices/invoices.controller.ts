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
import { StaffAccess } from '../common/auth/permissions';
import {
  CancelInvoiceDto,
  InvoicesQueryDto,
  IssueInvoiceDto,
} from './dto/invoice.dto';
import { InvoicesService } from './invoices.service';

@Controller('invoices')
@UseGuards(JwtAuthGuard)
export class InvoicesController {
  constructor(private readonly invoices: InvoicesService) {}

  @Get('order/:orderId')
  mine(@Param('orderId') orderId: string, @CurrentUser() user: TokenPayload) {
    return this.invoices.forCustomer(user.sub, orderId);
  }
}

@Controller('admin/invoices')
@StaffAccess('orders')
export class AdminInvoicesController {
  constructor(private readonly invoices: InvoicesService) {}

  @Get()
  list(@Query() query: InvoicesQueryDto) {
    return this.invoices.list(query);
  }

  @Get('pending')
  pending(@Query() query: InvoicesQueryDto) {
    return this.invoices.pending(query);
  }

  @Get('order/:orderId')
  forOrder(@Param('orderId') orderId: string) {
    return this.invoices.forOrder(orderId);
  }

  @Get(':id')
  detail(@Param('id') id: string) {
    return this.invoices.getById(id);
  }

  @Post()
  issue(@Body() dto: IssueInvoiceDto, @CurrentUser() user: TokenPayload) {
    return this.invoices.issue(dto.orderId, user.sub);
  }

  @Post(':id/send')
  @HttpCode(HttpStatus.OK)
  send(@Param('id') id: string) {
    return this.invoices.send(id);
  }

  @Patch(':id/cancel')
  cancel(
    @Param('id') id: string,
    @Body() dto: CancelInvoiceDto,
    @CurrentUser() user: TokenPayload,
  ) {
    return this.invoices.cancel(id, dto.reason, user.sub);
  }
}
