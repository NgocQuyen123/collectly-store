import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { isValidObjectId, Model } from 'mongoose';
import { escapeRegex, parsePagination } from '../common/query/pagination';
import { UsersService } from '../users/users.service';
import { CodQueryDto, type CodState, RecordCodDto } from './dto/cod.dto';
import { Order, OrderDocument } from './schemas/order.schema';

/**
 * Chỉ đơn COD đã giao qua ViettelPost mới có tiền thu hộ để đối soát
 * (bỏ đơn nhận tại cửa hàng và đơn tạo tay khách đã trả trước — `codAmount` = 0).
 */
const COD_DELIVERED = {
  paymentMethod: 'cod',
  status: 'delivered',
  deliveryMethod: { $ne: 'pickup' },
  codAmount: { $ne: 0 },
} as const;

const AMOUNT_DIFF = { $ne: ['$codRemittance.amount', '$totalPrice'] };

const STATE_FILTERS: Record<CodState, Record<string, unknown>> = {
  pending: { codRemittance: { $exists: false } },
  matched: {
    codRemittance: { $exists: true },
    $expr: { $eq: ['$codRemittance.amount', '$totalPrice'] },
  },
  mismatch: { codRemittance: { $exists: true }, $expr: AMOUNT_DIFF },
};

type StateRow = { _id: CodState; count: number; expected: number };

/** Đối soát dòng tiền COD: ghi nhận số ViettelPost chuyển về và so với số phải thu. */
@Injectable()
export class CodReconciliationService {
  constructor(
    @InjectModel(Order.name) private readonly orders: Model<OrderDocument>,
    private readonly users: UsersService,
  ) {}

  async list(query: CodQueryDto) {
    const { page, limit, skip } = parsePagination(query.page, 20, 50, 20);
    const filter: Record<string, unknown> = {
      ...COD_DELIVERED,
      ...(query.state ? STATE_FILTERS[query.state] : {}),
    };
    const search = query.search?.trim();
    if (search) {
      const pattern = new RegExp(escapeRegex(search), 'i');
      filter.$or = [{ code: pattern }, { 'shipment.trackingCode': pattern }];
    }
    const [data, total, summary] = await Promise.all([
      this.orders
        .find(filter)
        .select(
          'code totalPrice deliveredAt shipment.trackingCode shippingAddress.receiver codRemittance',
        )
        .sort({ deliveredAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      this.orders.countDocuments(filter).exec(),
      this.summary(),
    ]);
    return { data, total, page, limit, summary };
  }

  /** Số đơn COD đã giao mà chưa ghi nhận tiền ViettelPost chuyển về (huy hiệu ở menu quản trị). */
  async countPending() {
    return this.orders
      .countDocuments({ ...COD_DELIVERED, ...STATE_FILTERS.pending })
      .exec();
  }

  /** Ghi nhận bảng kê: mỗi dòng khớp theo mã vận đơn hoặc mã đơn, không ghi đè đơn đã đối soát. */
  async record(dto: RecordCodDto, actorId: string) {
    const [actor] = await this.users.findContacts([actorId]);
    const remittedAt = dto.remittedAt ? new Date(dto.remittedAt) : new Date();
    let matched = 0;
    let mismatched = 0;
    const failed: { key: string; reason: string }[] = [];
    for (const row of dto.rows) {
      const key = row.key.trim();
      const byKey = { $or: [{ 'shipment.trackingCode': key }, { code: key }] };
      const updated = await this.orders
        .findOneAndUpdate(
          {
            ...COD_DELIVERED,
            ...byKey,
            codRemittance: { $exists: false },
          },
          {
            $set: {
              codRemittance: {
                amount: row.amount,
                remittedAt,
                reference: dto.reference?.trim(),
                recordedBy: actor?.name ?? 'Quản trị viên',
              },
            },
          },
          { new: true },
        )
        .lean();
      if (!updated) {
        failed.push({ key, reason: await this.failureReason(byKey) });
      } else if (updated.totalPrice === row.amount) matched += 1;
      else mismatched += 1;
    }
    return { matched, mismatched, failed };
  }

  /** Nhập nhầm → xoá ghi nhận để đối soát lại. */
  async undo(id: string) {
    const result = isValidObjectId(id)
      ? await this.orders.updateOne(
          { _id: id, codRemittance: { $exists: true } },
          { $unset: { codRemittance: 1 } },
        )
      : null;
    if (!result?.modifiedCount)
      throw new NotFoundException('Đơn chưa được ghi nhận đối soát.');
    return { success: true };
  }

  private async failureReason(byKey: Record<string, unknown>) {
    const order = await this.orders
      .findOne(byKey)
      .select('paymentMethod status codRemittance deliveryMethod codAmount')
      .lean();
    if (!order) return 'Không tìm thấy đơn hàng';
    if (order.paymentMethod !== 'cod') return 'Không phải đơn COD';
    if (order.deliveryMethod === 'pickup' || order.codAmount === 0)
      return 'Đơn không thu hộ qua ViettelPost';
    if (order.status !== 'delivered') return 'Đơn chưa ở trạng thái đã giao';
    return 'Đơn đã được đối soát trước đó';
  }

  private async summary() {
    const rows = await this.orders.aggregate<StateRow>([
      { $match: COD_DELIVERED },
      {
        $group: {
          _id: {
            $cond: [
              { $not: ['$codRemittance'] },
              'pending',
              { $cond: [AMOUNT_DIFF, 'mismatch', 'matched'] },
            ],
          },
          count: { $sum: 1 },
          expected: { $sum: '$totalPrice' },
        },
      },
    ]);
    return Object.fromEntries(
      rows.map((row) => [
        row._id,
        { count: row.count, expected: row.expected },
      ]),
    );
  }
}
