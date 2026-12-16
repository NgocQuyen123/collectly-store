import { Injectable, Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { parseDate, parsePagination } from '../common/query/pagination';
import { UsersService } from '../users/users.service';
import { describeRequest } from './activity-labels';
import { ActivityLogQueryDto } from './dto/activity-log.dto';
import {
  ActivityLog,
  ActivityLogDocument,
} from './schemas/activity-log.schema';

export type ActivityInput = {
  actorId: string;
  actorRole: string;
  method: string;
  path: string;
  statusCode?: number;
  success: boolean;
  error?: string;
  ip?: string;
};

/** Ghi và tra cứu nhật ký hoạt động của admin/nhân viên (UC41). */
@Injectable()
export class AuditService {
  private readonly logger = new Logger(AuditService.name);
  private readonly names = new Map<string, string>();

  constructor(
    @InjectModel(ActivityLog.name)
    private readonly logs: Model<ActivityLogDocument>,
    private readonly users: UsersService,
  ) {}

  async record(input: ActivityInput) {
    try {
      const { module, targetId, action } = describeRequest(
        input.method,
        input.path,
      );
      await this.logs.create({
        ...input,
        path: input.path.split('?')[0].slice(0, 300),
        actorId: new Types.ObjectId(input.actorId),
        actorName: await this.nameOf(input.actorId),
        module,
        targetId,
        action,
        error: input.error?.slice(0, 300),
      });
    } catch (error) {
      this.logger.warn(
        `Could not write activity log: ${error instanceof Error ? error.message : String(error)}`,
      );
    }
  }

  async list(query: ActivityLogQueryDto) {
    const { page, limit, skip } = parsePagination(query.page, 30, 100, 30);
    const filter: Record<string, unknown> = {};
    if (query.actorId) filter.actorId = new Types.ObjectId(query.actorId);
    if (query.module) filter.module = query.module;
    if (query.success) filter.success = query.success === 'true';
    const from = parseDate(query.from);
    const to = parseDate(query.to);
    if (from || to)
      filter.createdAt = {
        ...(from ? { $gte: from } : {}),
        ...(to ? { $lte: to } : {}),
      };
    const [data, total] = await Promise.all([
      this.logs
        .find(filter)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      this.logs.countDocuments(filter).exec(),
    ]);
    return { data, total, page, limit };
  }

  private async nameOf(actorId: string) {
    const cached = this.names.get(actorId);
    if (cached) return cached;
    const [user] = await this.users.findContacts([actorId]);
    const name = user?.name ?? 'Không rõ';
    if (this.names.size > 500) this.names.clear();
    this.names.set(actorId, name);
    return name;
  }
}
