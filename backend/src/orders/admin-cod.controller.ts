import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  Query,
} from '@nestjs/common';
import { CurrentUser } from '../common/auth/current-user.decorator';
import type { TokenPayload } from '../common/auth/jwt';
import { StaffAccess } from '../common/auth/permissions';
import { CodReconciliationService } from './cod-reconciliation.service';
import { CodQueryDto, RecordCodDto } from './dto/cod.dto';

/** Đối soát tiền thu hộ (COD) với ViettelPost. */
@Controller('admin/cod')
@StaffAccess('payments')
export class AdminCodController {
  constructor(private readonly cod: CodReconciliationService) {}

  @Get()
  list(@Query() query: CodQueryDto) {
    return this.cod.list(query);
  }

  @Post()
  record(@Body() dto: RecordCodDto, @CurrentUser() user: TokenPayload) {
    return this.cod.record(dto, user.sub);
  }

  @Delete(':id')
  undo(@Param('id') id: string) {
    return this.cod.undo(id);
  }
}
