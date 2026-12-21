import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { isValidObjectId, Model, Types } from 'mongoose';
import { isDuplicateKey } from '../common/mongo/mongo-errors';
import { escapeRegex, parsePagination } from '../common/query/pagination';
import { NotificationsService } from '../notifications/notifications.service';
import { UsersService } from '../users/users.service';
import {
  CompleteRefundDto,
  RefundBankAccountDto,
  RefundQueryDto,
} from './dto/refund.dto';
import { buildRefundQrUrl, refundTransferContent } from './refund-qr';
import {
  Refund,
  RefundDocument,
  type RefundSource,
} from './schemas/refund.schema';

export type RefundRequestInput = {
  orderId?: Types.ObjectId | string;
  orderCode?: string;
  userId?: Types.ObjectId | string;
  amount: number;
  reason: string;
  source: RefundSource;
  bankAccount?: RefundBankAccountDto;
  transactionId?: string;
  returnRequestId?: Types.ObjectId;
  createdBy?: string;
};

const money = (value: number) => `${value.toLocaleString('vi-VN')}đ`;

/** Quản lý hoàn tiền (UC33): tạo yêu cầu từ huỷ đơn / đổi trả / tiền thừa, xác nhận đã chuyển. */
@Injectable()
export class RefundsService {
  constructor(
    @InjectModel(Refund.name) private readonly refunds: Model<RefundDocument>,
    private readonly notifications: NotificationsService,
    private readonly users: UsersService,
  ) {}

  /** Tạo yêu cầu hoàn tiền; trùng giao dịch gốc thì trả bản đã có. */
  async createRequest(input: RefundRequestInput) {
    if (!Number.isSafeInteger(input.amount) || input.amount <= 0) return null;
    try {
      const created = await this.refunds.create({
        ...input,
        orderId: input.orderId ? new Types.ObjectId(input.orderId) : undefined,
        userId: input.userId ? new Types.ObjectId(input.userId) : undefined,
        status: 'pending',
      });
      void this.notifications
        .notifyStaff({
          type: 'refund',
          title: `Yêu cầu hoàn tiền ${money(input.amount)}`,
          body: `${input.orderCode ? `Đơn ${input.orderCode}: ` : ''}${input.reason}`,
          link: '/admin/refunds',
        })
        .catch(() => undefined);
      return created.toObject();
    } catch (error) {
      if (isDuplicateKey(error) && input.returnRequestId) {
        return this.refunds
          .findOne({ returnRequestId: input.returnRequestId })
          .lean();
      }
      if (isDuplicateKey(error) && input.transactionId) {
        return this.refunds
          .findOne({ transactionId: input.transactionId })
          .lean();
      }
      throw error;
    }
  }

  findForReturn(returnRequestId: Types.ObjectId) {
    return this.refunds.findOne({ returnRequestId }).lean();
  }

  async returnSummary(orderId: Types.ObjectId) {
    const rows = await this.refunds
      .find({ orderId, returnRequestId: { $exists: true } })
      .select('status amount')
      .lean();
    return rows.length
      ? {
          status: rows.some((row) => row.status === 'pending')
            ? 'pending'
            : 'completed',
          amount: rows.reduce((total, row) => total + row.amount, 0),
        }
      : null;
  }

  /** Tổng tiền đã/đang hoàn của một đơn (cả yêu cầu chưa chuyển) — để không hoàn vượt số đã thu. */
  async totalForOrder(orderId: string | Types.ObjectId) {
    const [row] = await this.refunds.aggregate<{ total: number }>([
      { $match: { orderId: new Types.ObjectId(orderId) } },
      { $group: { _id: null, total: { $sum: '$amount' } } },
    ]);
    return row?.total ?? 0;
  }

  listForOrder(orderId: string | Types.ObjectId) {
    return this.refunds
      .find({ orderId: new Types.ObjectId(orderId) })
      .sort({ createdAt: -1 })
      .lean();
  }

  /** Số khoản hoàn tiền đang chờ chuyển cho khách (huy hiệu ở menu quản trị). */
  async countPending() {
    return this.refunds.countDocuments({ status: 'pending' }).exec();
  }

  async list(query: RefundQueryDto) {
    const { page, limit, skip } = parsePagination(query.page, 20, 50, 20);
    const filter: Record<string, unknown> = {};
    if (query.status) filter.status = query.status;
    const search = query.search?.trim();
    if (search) filter.orderCode = new RegExp(escapeRegex(search), 'i');
    const [data, total, pendingAmount] = await Promise.all([
      this.refunds
        .find(filter)
        .sort({ status: -1, createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      this.refunds.countDocuments(filter).exec(),
      this.refunds.aggregate<{ total: number }>([
        { $match: { status: 'pending' } },
        { $group: { _id: null, total: { $sum: '$amount' } } },
      ]),
    ]);
    return {
      // Khoản đang chờ chuyển kèm QR điền sẵn để nhân viên quét, không phải gõ tay.
      data: data.map((refund) =>
        refund.status === 'pending'
          ? {
              ...refund,
              transferContent: refundTransferContent(refund.orderCode),
              qrUrl: buildRefundQrUrl(
                refund.bankAccount,
                refund.amount,
                refund.orderCode,
              ),
            }
          : refund,
      ),
      total,
      page,
      limit,
      pendingAmount: pendingAmount[0]?.total ?? 0,
    };
  }

  listMine(userId: string) {
    return this.refunds
      .find({ userId: new Types.ObjectId(userId) })
      .sort({ createdAt: -1 })
      .limit(50)
      .lean();
  }

  /** Kế toán xác nhận đã chuyển tiền hoàn (nguyên tử: chỉ từ pending). */
  async complete(id: string, dto: CompleteRefundDto, actorId: string) {
    const transactionRef = dto.transactionRef.trim();
    if (!transactionRef)
      throw new BadRequestException('Vui lòng nhập mã giao dịch hoàn tiền.');
    if (!isValidObjectId(id))
      throw new NotFoundException('Không tìm thấy yêu cầu hoàn tiền');
    const [actor] = await this.users.findContacts([actorId]);
    const updated = await this.refunds
      .findOneAndUpdate(
        { _id: id, status: 'pending' },
        {
          $set: {
            status: 'completed',
            transactionRef,
            note: dto.note?.trim(),
            processedBy: actor?.name ?? actorId,
            processedAt: new Date(),
            ...(dto.bankAccount ? { bankAccount: dto.bankAccount } : {}),
          },
        },
        { new: true },
      )
      .lean();
    if (!updated) {
      const exists = await this.refunds.exists({ _id: id });
      if (!exists)
        throw new NotFoundException('Không tìm thấy yêu cầu hoàn tiền');
      throw new ConflictException('Yêu cầu này đã được hoàn tiền.');
    }
    if (updated.userId) {
      await this.notifications
        .notifyUser(updated.userId, {
          type: 'refund',
          title: 'Đã hoàn tiền',
          body: `${money(updated.amount)}${updated.orderCode ? ` cho đơn ${updated.orderCode}` : ''} đã được chuyển. Mã giao dịch: ${updated.transactionRef}`,
          link: '/tai-khoan/hoan-tien',
        })
        .catch(() => undefined);
    }
    return updated;
  }
}
