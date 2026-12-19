import { IsIn, IsNotEmpty, IsOptional, IsString } from 'class-validator';
import { REPORT_RANGES, type ReportRange } from '../report-range';

export class DashboardQueryDto {
  @IsOptional() @IsIn(REPORT_RANGES) range?: ReportRange;
}

export const EXPORT_TYPES = [
  'revenue',
  'orders',
  'inventory',
  'shipping',
  'transactions',
] as const;
export type ExportType = (typeof EXPORT_TYPES)[number];

export class ExportReportDto {
  @IsOptional()
  @IsIn(['csv', 'xlsx'])
  format?: 'csv' | 'xlsx';

  @IsIn(EXPORT_TYPES, { message: 'Loại báo cáo không hợp lệ' })
  type: ExportType;
  @IsString()
  @IsNotEmpty({ message: 'Vui lòng chọn ngày bắt đầu' })
  from: string;
  @IsString()
  @IsNotEmpty({ message: 'Vui lòng chọn ngày kết thúc' })
  to: string;
}

export class FreeShippingStatsQueryDto {
  @IsOptional() @IsString() from?: string;
  @IsOptional() @IsString() to?: string;
}
