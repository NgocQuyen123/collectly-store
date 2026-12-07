import {
  BadRequestException,
  Controller,
  Get,
  Param,
  Query,
} from '@nestjs/common';
import { LocationsService } from './locations.service';

@Controller('locations')
export class LocationsController {
  constructor(private readonly locations: LocationsService) {}

  @Get('provinces')
  getProvinces(
    @Query('search') search?: string,
    @Query('refresh') refresh?: string,
  ) {
    return this.locations.getProvinces({
      search,
      refresh: this.isTruthyFlag(refresh),
    });
  }

  @Get('wards')
  getWardsByQuery(
    @Query('provinceId') provinceId?: string,
    @Query('search') search?: string,
    @Query('refresh') refresh?: string,
  ) {
    return this.resolveWards(provinceId, search, refresh);
  }

  @Get('provinces/:provinceId/wards')
  getWardsByProvinceParam(
    @Param('provinceId') provinceId: string,
    @Query('search') search?: string,
    @Query('refresh') refresh?: string,
  ) {
    return this.resolveWards(provinceId, search, refresh);
  }

  private resolveWards(
    rawProvinceId: string | undefined,
    search?: string,
    refresh?: string,
  ) {
    const parsedId = Number(rawProvinceId);
    if (!rawProvinceId || !Number.isInteger(parsedId) || parsedId <= 0) {
      throw new BadRequestException('provinceId phải là số nguyên dương');
    }

    return this.locations.getWards(parsedId, {
      search,
      refresh: this.isTruthyFlag(refresh),
    });
  }

  private isTruthyFlag(value?: string): boolean {
    return value === 'true' || value === '1';
  }
}
