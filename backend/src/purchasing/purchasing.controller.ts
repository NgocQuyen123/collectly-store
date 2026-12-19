import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Put,
  Query,
} from '@nestjs/common';
import { CurrentUser } from '../common/auth/current-user.decorator';
import type { TokenPayload } from '../common/auth/jwt';
import { StaffAccess } from '../common/auth/permissions';
import {
  CreateReceiptDto,
  ReceiptsQueryDto,
  SupplierDto,
  SupplierStatusDto,
  SuppliersQueryDto,
} from './dto/purchasing.dto';
import { StockReceiptsService } from './stock-receipts.service';
import { SuppliersService } from './suppliers.service';

@Controller('admin/suppliers')
@StaffAccess('inventory')
export class SuppliersController {
  constructor(private readonly suppliers: SuppliersService) {}

  @Get()
  list(@Query() query: SuppliersQueryDto) {
    return this.suppliers.list(query);
  }

  @Post()
  create(@Body() dto: SupplierDto) {
    return this.suppliers.create(dto);
  }

  @Put(':id')
  update(@Param('id') id: string, @Body() dto: SupplierDto) {
    return this.suppliers.update(id, dto);
  }

  @Patch(':id/status')
  setStatus(@Param('id') id: string, @Body() dto: SupplierStatusDto) {
    return this.suppliers.setActive(id, dto.isActive);
  }
}

@Controller('admin/stock-receipts')
@StaffAccess('inventory')
export class StockReceiptsController {
  constructor(private readonly receipts: StockReceiptsService) {}

  @Get()
  list(@Query() query: ReceiptsQueryDto) {
    return this.receipts.list(query);
  }

  @Get(':id')
  detail(@Param('id') id: string) {
    return this.receipts.detail(id);
  }

  @Post()
  create(@Body() dto: CreateReceiptDto, @CurrentUser() user: TokenPayload) {
    return this.receipts.create(dto, user.sub);
  }
}
