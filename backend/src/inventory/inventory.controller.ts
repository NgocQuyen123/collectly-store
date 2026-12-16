import { Body, Controller, Get, Post, Query } from '@nestjs/common';
import { CurrentUser } from '../common/auth/current-user.decorator';
import type { TokenPayload } from '../common/auth/jwt';
import { StaffAccess } from '../common/auth/permissions';
import {
  AdjustStockDto,
  InventoryLogQueryDto,
  InventoryQueryDto,
} from './dto/inventory.dto';
import { InventoryService } from './inventory.service';

@Controller('admin/inventory')
@StaffAccess('inventory')
export class InventoryController {
  constructor(private readonly inventory: InventoryService) {}

  @Get()
  overview(@Query() query: InventoryQueryDto) {
    return this.inventory.overview(query);
  }

  @Get('logs')
  logs(@Query() query: InventoryLogQueryDto) {
    return this.inventory.listLogs(query);
  }

  @Post('adjust')
  adjust(@Body() dto: AdjustStockDto, @CurrentUser() user: TokenPayload) {
    return this.inventory.adjust(dto, user.sub);
  }
}
