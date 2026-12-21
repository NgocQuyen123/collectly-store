import { Controller, Get, Query } from '@nestjs/common';
import { StaffAccess } from '../common/auth/permissions';
import { AuditService } from './audit.service';
import { ActivityLogQueryDto } from './dto/activity-log.dto';

@Controller('admin/activity-logs')
@StaffAccess()
export class AuditController {
  constructor(private readonly audit: AuditService) {}

  @Get()
  list(@Query() query: ActivityLogQueryDto) {
    return this.audit.list(query);
  }
}
