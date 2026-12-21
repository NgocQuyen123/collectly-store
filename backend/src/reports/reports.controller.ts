import { Controller, Get, Query } from '@nestjs/common';
import { StaffAccess } from '../common/auth/permissions';
import {
  DashboardQueryDto,
  ExportReportDto,
  FreeShippingStatsQueryDto,
} from './dto/report.dto';
import { ReportsService } from './reports.service';

@Controller('admin')
@StaffAccess('reports')
export class ReportsController {
  constructor(private readonly reports: ReportsService) {}

  @Get('dashboard')
  dashboard(@Query() query: DashboardQueryDto) {
    return this.reports.dashboard(query);
  }

  @Get('reports/free-shipping')
  freeShipping(@Query() query: FreeShippingStatsQueryDto) {
    return this.reports.freeShippingStats(query);
  }

  @Get('reports/revenue')
  revenue(@Query() dto: ExportReportDto) {
    return this.reports.revenueReport(dto);
  }

  @Get('reports/preview')
  preview(@Query() dto: ExportReportDto) {
    return this.reports.preview(dto);
  }

  @Get('reports/export')
  export(@Query() dto: ExportReportDto) {
    return this.reports.export(dto);
  }
}
