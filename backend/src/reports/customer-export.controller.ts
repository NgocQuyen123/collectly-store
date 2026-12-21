import { Controller, Get, Query } from '@nestjs/common';
import { StaffAccess } from '../common/auth/permissions';
import { CustomerExportService } from './customer-export.service';
import { CustomerExportQueryDto } from './dto/customer-export.dto';

/** Xuất Excel danh sách khách — quyền "customers" (khác quyền "reports" của các báo cáo). */
@Controller('admin/customer-export')
@StaffAccess('customers')
export class CustomerExportController {
  constructor(private readonly customers: CustomerExportService) {}

  @Get()
  export(@Query() query: CustomerExportQueryDto) {
    return this.customers.export(query);
  }
}
