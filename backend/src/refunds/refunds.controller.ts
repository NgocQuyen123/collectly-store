import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Query,
  UseGuards,
} from '@nestjs/common';
import { CurrentUser } from '../common/auth/current-user.decorator';
import { JwtAuthGuard } from '../common/auth/jwt-auth.guard';
import type { TokenPayload } from '../common/auth/jwt';
import { StaffAccess } from '../common/auth/permissions';
import { CompleteRefundDto, RefundQueryDto } from './dto/refund.dto';
import { RefundsService } from './refunds.service';

@Controller('refunds')
export class RefundsController {
  constructor(private readonly refunds: RefundsService) {}

  @Get('me')
  @UseGuards(JwtAuthGuard)
  listMine(@CurrentUser() user: TokenPayload) {
    return this.refunds.listMine(user.sub);
  }
}

@Controller('admin/refunds')
@StaffAccess('payments')
export class AdminRefundsController {
  constructor(private readonly refunds: RefundsService) {}

  @Get()
  list(@Query() query: RefundQueryDto) {
    return this.refunds.list(query);
  }

  @Patch(':id/complete')
  complete(
    @Param('id') id: string,
    @Body() dto: CompleteRefundDto,
    @CurrentUser() user: TokenPayload,
  ) {
    return this.refunds.complete(id, dto, user.sub);
  }
}
