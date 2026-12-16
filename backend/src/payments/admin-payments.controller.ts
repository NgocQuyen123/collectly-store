import { Body, Controller, Get, Param, Post, Query } from '@nestjs/common';
import { CurrentUser } from '../common/auth/current-user.decorator';
import type { TokenPayload } from '../common/auth/jwt';
import { StaffAccess } from '../common/auth/permissions';
import {
  AssignTransactionDto,
  TransactionsQueryDto,
} from './dto/transaction.dto';
import { PaymentTransactionsService } from './payment-transactions.service';

@Controller('admin/payments/transactions')
@StaffAccess('payments')
export class AdminPaymentsController {
  constructor(private readonly transactions: PaymentTransactionsService) {}

  @Get()
  list(@Query() query: TransactionsQueryDto) {
    return this.transactions.list(query);
  }

  @Post(':id/assign')
  assign(
    @Param('id') id: string,
    @Body() dto: AssignTransactionDto,
    @CurrentUser() user: TokenPayload,
  ) {
    return this.transactions.assign(id, dto, user.sub);
  }
}
