import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { isValidObjectId, Model } from 'mongoose';
import {
  escapeRegex,
  parseDate,
  parsePagination,
} from '../common/query/pagination';
import { OrderReconciliationService } from '../orders/order-reconciliation.service';
import { UsersService } from '../users/users.service';
import {
  AssignTransactionDto,
  TransactionsQueryDto,
} from './dto/transaction.dto';
import { PaymentMatchingService } from './payment-matching.service';
import { WebhookLog, WebhookLogDocument } from './schemas/webhook-log.schema';

const MATCH_LABELS: Record<string, string> = {
  matched: 'Khớp',
  underpaid: 'Chuyển thiếu',
  overpaid: 'Chuyển thừa',
  late: 'Thanh toán trễ',
  unmatched: 'Chưa khớp',
};

/** Đối soát giao dịch cho admin (UC32): danh sách, gán tay giao dịch chưa khớp, xuất báo cáo. */
@Injectable()
export class PaymentTransactionsService {
  constructor(
    @InjectModel(WebhookLog.name)
    private readonly logs: Model<WebhookLogDocument>,
    private readonly orders: OrderReconciliationService,
    private readonly matching: PaymentMatchingService,
    private readonly users: UsersService,
  ) {}

  async list(query: TransactionsQueryDto) {
    const { page, limit, skip } = parsePagination(query.page, 20, 50, 20);
    const filter: Record<string, unknown> = {
      transferType: 'in',
      matchStatus: { $exists: true },
    };
    if (query.matchStatus) filter.matchStatus = query.matchStatus;
    const from = parseDate(query.from);
    const to = parseDate(query.to);
    if (from || to)
      filter.createdAt = {
        ...(from ? { $gte: from } : {}),
        ...(to ? { $lte: to } : {}),
      };
    const search = query.search?.trim();
    if (search) {
      const expression = new RegExp(escapeRegex(search), 'i');
      filter.$or = [
        { code: expression },
        { content: expression },
        { transactionId: expression },
      ];
    }
    const [data, total, counts] = await Promise.all([
      this.logs
        .find(filter)
        .select('-payload')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      this.logs.countDocuments(filter).exec(),
      this.logs.aggregate<{ _id: string; count: number; amount: number }>([
        { $match: { transferType: 'in', matchStatus: { $exists: true } } },
        {
          $group: {
            _id: '$matchStatus',
            count: { $sum: 1 },
            amount: { $sum: '$amount' },
          },
        },
      ]),
    ]);
    return {
      data,
      total,
      page,
      limit,
      counts: Object.fromEntries(
        counts.map((row) => [
          row._id,
          { count: row.count, amount: row.amount },
        ]),
      ),
    };
  }

  /** Số giao dịch tiền vào chưa khớp đơn nào, chờ gán tay (huy hiệu ở menu quản trị). */
  async countUnmatched() {
    return this.logs
      .countDocuments({ transferType: 'in', matchStatus: 'unmatched' })
      .exec();
  }

  /** Gán giao dịch chưa khớp vào một đơn rồi đối soát như webhook (UC32 4a). */
  async assign(id: string, dto: AssignTransactionDto, actorId: string) {
    if (!isValidObjectId(id))
      throw new NotFoundException('Không tìm thấy giao dịch');
    const log = await this.logs.findById(id).exec();
    if (!log) throw new NotFoundException('Không tìm thấy giao dịch');
    if (log.matchStatus !== 'unmatched')
      throw new ConflictException('Chỉ gán được giao dịch chưa khớp.');
    const order = await this.orders.findByCode(dto.orderCode);
    if (!order)
      throw new NotFoundException(`Không tìm thấy đơn ${dto.orderCode}`);

    // Khoá giao dịch trước khi khớp để hai admin không gán cùng lúc.
    const claimed = await this.logs.updateOne(
      { _id: log._id, matchStatus: 'unmatched' },
      { $set: { matchStatus: 'matched', code: order.code } },
    );
    if (!claimed.modifiedCount)
      throw new ConflictException('Giao dịch vừa được xử lý.');

    const [actor] = await this.users.findContacts([actorId]);
    const result = await this.matching.match(order, {
      transactionId: log.transactionId,
      amount: log.amount ?? 0,
      referenceCode:
        typeof log.payload?.referenceCode === 'string'
          ? log.payload.referenceCode
          : undefined,
      at: log.transactionAt ?? log.createdAt ?? new Date(),
    });
    return this.logs
      .findByIdAndUpdate(
        log._id,
        {
          $set: {
            status:
              result.matchStatus === 'matched' ? 'processed' : 'manual_review',
            matchStatus: result.matchStatus,
            note: `Gán tay vào ${order.code}${result.note ? `. ${result.note}` : ''}`,
            assignedBy: actor?.name ?? actorId,
          },
        },
        { new: true },
      )
      .select('-payload')
      .lean();
  }

  /** Dòng xuất báo cáo giao dịch (UC39). */
  async exportRows(from: Date, to: Date) {
    const logs = await this.logs
      .find({
        transferType: 'in',
        matchStatus: { $exists: true },
        createdAt: { $gte: from, $lt: to },
      })
      .sort({ createdAt: 1 })
      .lean();
    return logs.map((log) => [
      log.transactionId,
      (log.transactionAt ?? log.createdAt)?.toISOString(),
      log.amount ?? 0,
      log.code ?? '',
      MATCH_LABELS[log.matchStatus ?? ''] ?? '',
      log.content ?? '',
      log.note ?? '',
    ]);
  }
}
