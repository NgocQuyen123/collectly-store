import { Body, Controller, Get, Param, Patch, Post, Put } from '@nestjs/common';
import { StaffAccess } from '../common/auth/permissions';
import { CouponsService } from './coupons.service';
import { CouponDto, CouponStatusDto } from './dto/coupon.dto';

/** Quản lý mã giảm giá (UC34, quyền `marketing`). */
@Controller('admin/coupons')
@StaffAccess('marketing')
export class CouponsController {
  constructor(private readonly coupons: CouponsService) {}

  @Get()
  list() {
    return this.coupons.list();
  }

  @Get(':id/stats')
  stats(@Param('id') id: string) {
    return this.coupons.usageStats(id);
  }

  @Post()
  create(@Body() dto: CouponDto) {
    return this.coupons.create(dto);
  }

  @Put(':id')
  update(@Param('id') id: string, @Body() dto: CouponDto) {
    return this.coupons.update(id, dto);
  }

  @Patch(':id/status')
  setActive(@Param('id') id: string, @Body() dto: CouponStatusDto) {
    return this.coupons.setActive(id, dto.isActive);
  }
}
