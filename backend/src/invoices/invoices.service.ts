import {
  BadRequestException,
  ConflictException,
  Injectable,
  Logger,
  NotFoundException,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectModel } from '@nestjs/mongoose';
import { isValidObjectId, Model, Types } from 'mongoose';
import { MailService } from '../common/mail/mail.service';
import { isDuplicateKey } from '../common/mongo/mongo-errors';
import {
  escapeRegex,
  parseDate,
  parsePagination,
} from '../common/query/pagination';
import { OrderLookupService } from '../orders/order-lookup.service';
import { StoreProfileService } from '../store-profile/store-profile.service';
import { UsersService } from '../users/users.service';
import { InvoicesQueryDto } from './dto/invoice.dto';
import {
  buildInvoiceContent,
  type InvoiceOrder,
  isInvoiceable,
} from './invoice-content';
import { buildInvoiceEmail } from './invoice-email';
import { Invoice, InvoiceDocument } from './schemas/invoice.schema';

const NUMBER_ATTEMPTS = 5;

/** Phát hành, lưu trữ, gửi và huỷ hóa đơn bán hàng. */
@Injectable()
export class InvoicesService {
  private readonly logger = new Logger(InvoicesService.name);

  constructor(
    @InjectModel(Invoice.name)
    private readonly invoices: Model<InvoiceDocument>,
    private readonly orders: OrderLookupService,
    private readonly storeProfile: StoreProfileService,
    private readonly users: UsersService,
    private readonly mail: MailService,
    private readonly config: ConfigService,
  ) {}

  async list(query: InvoicesQueryDto) {
    const { page, limit, skip } = parsePagination(query.page, 20, 50, 20);
    const filter: Record<string, unknown> = {};
    if (query.status) filter.status = query.status;
    if (query.sent) filter.sentAt = { $exists: query.sent === 'yes' };
    const from = parseDate(query.from);
    const to = parseDate(query.to);
    if (from || to) {
      filter.issuedAt = {
        ...(from ? { $gte: from } : {}),
        ...(to ? { $lte: new Date(to.getTime() + 86_399_999) } : {}),
      };
    }
    const search = query.search?.trim();
    if (search) {
      const pattern = new RegExp(escapeRegex(search), 'i');
      filter.$or = [
        { 'content.orderCode': pattern },
        { 'content.buyer.name': pattern },
        { 'content.buyer.phone': pattern },
        { 'content.buyer.email': pattern },
        ...(/^\d+$/.test(search) ? [{ number: Number(search) }] : []),
      ];
    }
    const [data, total, [sum]] = await Promise.all([
      this.invoices
        .find(filter)
        .sort({ number: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      this.invoices.countDocuments(filter).exec(),
      // Doanh thu chỉ tính hóa đơn còn hiệu lực trong bộ lọc.
      this.invoices.aggregate<{ count: number; amount: number }>([
        { $match: { $and: [filter, { status: 'issued' }] } },
        {
          $group: {
            _id: null,
            count: { $sum: 1 },
            amount: { $sum: '$content.totalPrice' },
          },
        },
      ]),
    ]);
    return {
      data,
      total,
      page,
      limit,
      summary: { count: sum?.count ?? 0, amount: sum?.amount ?? 0 },
    };
  }

  /** Đơn đủ điều kiện nhưng chưa có hóa đơn còn hiệu lực. */
  async pending(query: InvoicesQueryDto) {
    const { page, limit, skip } = parsePagination(query.page, 20, 50, 20);
    const issued: Types.ObjectId[] = await this.invoices.distinct('orderId', {
      status: 'issued',
    });
    const result = await this.orders.findInvoiceable({
      excludeIds: issued,
      search: query.search,
      skip,
      limit,
    });
    return { ...result, page, limit };
  }

  async getById(id: string) {
    const invoice = isValidObjectId(id)
      ? await this.invoices.findById(id).lean()
      : null;
    if (!invoice) throw new NotFoundException('Không tìm thấy hóa đơn.');
    return invoice;
  }

  /** Hóa đơn hiện hành của đơn; chưa phát hành thì trả bản nháp để admin xem trước. */
  async forOrder(orderId: string) {
    const invoice = await this.findIssued(orderId);
    if (invoice) return { invoice, draft: null };
    const order = await this.findOrder(orderId);
    return {
      invoice: null,
      draft: isInvoiceable(order) ? await this.contentOf(order) : null,
    };
  }

  /** Khách xem hóa đơn của chính mình; chỉ bản đã phát hành. */
  async forCustomer(userId: string, orderId: string) {
    const invoice = isValidObjectId(orderId)
      ? await this.invoices
          .findOne({
            orderId: new Types.ObjectId(orderId),
            userId: new Types.ObjectId(userId),
          })
          .sort({ number: -1 })
          .select('-issuedBy -cancelledBy -sentTo -sendCount')
          .lean()
      : null;
    return { invoice };
  }

  async issue(orderId: string, actorId: string) {
    return this.issueAs(orderId, await this.actorName(actorId));
  }

  /**
   * Tự phát hành hóa đơn cho đơn đã thu đủ tiền rồi gửi email cho khách.
   * Không ném lỗi (chạy sau khi đã ghi nhận thanh toán); đơn đã có hóa đơn (kể cả đã huỷ) thì bỏ qua.
   */
  async issueAndSendForOrder(orderId: string) {
    try {
      if (await this.invoices.exists({ orderId: new Types.ObjectId(orderId) }))
        return;
      const invoice = await this.issueAs(orderId, 'Hệ thống');
      if (invoice.content.buyer.email) await this.send(invoice._id.toString());
    } catch (error) {
      this.logger.warn(
        `Không tự phát hành/gửi được hóa đơn cho đơn ${orderId}: ${error instanceof Error ? error.message : String(error)}`,
      );
    }
  }

  private async issueAs(orderId: string, issuedBy: string) {
    const existing = await this.findIssued(orderId);
    if (existing) return existing;
    const order = await this.findOrder(orderId);
    if (!isInvoiceable(order))
      throw new ConflictException(
        'Chỉ xuất hóa đơn cho đơn đã thanh toán và không bị huỷ.',
      );
    const content = await this.contentOf(order);
    for (let attempt = 0; attempt < NUMBER_ATTEMPTS; attempt += 1) {
      // Lấy số kế tiếp từ hóa đơn cuối: lỗi giữa chừng không làm nhảy số.
      const last = await this.invoices
        .findOne()
        .sort({ number: -1 })
        .select('number')
        .lean();
      try {
        const created = await this.invoices.create({
          number: (last?.number ?? 0) + 1,
          orderId: order._id,
          userId: order.userId,
          content,
          status: 'issued',
          issuedAt: new Date(),
          issuedBy,
        });
        return created.toObject();
      } catch (error) {
        if (!isDuplicateKey(error)) throw error;
        const concurrent = await this.findIssued(orderId);
        if (concurrent) return concurrent;
      }
    }
    throw new ConflictException('Không cấp được số hóa đơn, vui lòng thử lại.');
  }

  async send(id: string) {
    const invoice = await this.getById(id);
    if (invoice.status !== 'issued')
      throw new ConflictException('Hóa đơn đã huỷ, không gửi được.');
    const to = invoice.content.buyer.email;
    if (!to)
      throw new BadRequestException('Khách hàng không có địa chỉ email.');
    const base =
      this.config.get<string>('FRONTEND_URL') || 'http://localhost:3000';
    const message = buildInvoiceEmail(
      invoice,
      `${base.replace(/\/+$/, '')}/tai-khoan/don-hang/${invoice.orderId.toString()}/hoa-don`,
    );
    try {
      await this.mail.send({ to, ...message });
    } catch (error) {
      if (error instanceof ServiceUnavailableException) throw error;
      throw new ServiceUnavailableException(
        'Không gửi được email. Kiểm tra cấu hình SMTP và thử lại.',
      );
    }
    await this.invoices.updateOne(
      { _id: invoice._id },
      { $set: { sentAt: new Date(), sentTo: to }, $inc: { sendCount: 1 } },
    );
    return this.getById(id);
  }

  /** Huỷ hóa đơn (vẫn lưu); đơn đó có thể được phát hành lại với số mới. */
  async cancel(id: string, reason: string, actorId: string) {
    await this.getById(id);
    const updated = await this.invoices
      .findOneAndUpdate(
        { _id: id, status: 'issued' },
        {
          $set: {
            status: 'cancelled',
            cancelReason: reason.trim(),
            cancelledAt: new Date(),
            cancelledBy: await this.actorName(actorId),
          },
        },
        { new: true },
      )
      .lean();
    if (!updated) throw new ConflictException('Hóa đơn đã được huỷ trước đó.');
    return updated;
  }

  private findIssued(orderId: string) {
    if (!isValidObjectId(orderId)) return Promise.resolve(null);
    return this.invoices
      .findOne({ orderId: new Types.ObjectId(orderId), status: 'issued' })
      .lean();
  }

  private async findOrder(orderId: string) {
    const order = await this.orders.findById(orderId);
    if (!order) throw new NotFoundException('Không tìm thấy đơn hàng.');
    return order;
  }

  private async contentOf(order: InvoiceOrder & { userId: Types.ObjectId }) {
    const [seller, [buyer]] = await Promise.all([
      this.storeProfile.get(),
      this.users.findContacts([order.userId.toString()]),
    ]);
    return buildInvoiceContent(order, seller, buyer?.email ?? '');
  }

  private async actorName(actorId: string) {
    const [actor] = await this.users.findContacts([actorId]);
    return actor?.name ?? 'Quản trị viên';
  }
}
