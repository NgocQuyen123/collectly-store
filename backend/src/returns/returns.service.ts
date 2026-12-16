import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { isValidObjectId, Model, Types } from 'mongoose';
import { escapeRegex, parsePagination } from '../common/query/pagination';
import { InventoryService } from '../inventory/inventory.service';
import { NotificationsService } from '../notifications/notifications.service';
import { OrderLookupService } from '../orders/order-lookup.service';
import { RefundsService } from '../refunds/refunds.service';
import { UsersService } from '../users/users.service';
import {
  CreateReturnDto,
  ReceiveReturnDto,
  ReturnsQueryDto,
  ReviewReturnDto,
} from './dto/return.dto';
import {
  ReturnRequest,
  ReturnRequestDocument,
  type ReturnStatus,
} from './schemas/return-request.schema';

const RETURN_WINDOW_DAYS = 7;
const OPEN_STATUSES: ReturnStatus[] = ['pending', 'approved', 'received'];

/** Đổi/trả hàng: khách gửi yêu cầu trong 7 ngày (UC19), admin duyệt / nhận hàng / hoàn tiền (UC31). */
@Injectable()
export class ReturnsService {
  constructor(
    @InjectModel(ReturnRequest.name)
    private readonly returns: Model<ReturnRequestDocument>,
    private readonly orders: OrderLookupService,
    private readonly inventory: InventoryService,
    private readonly refunds: RefundsService,
    private readonly notifications: NotificationsService,
    private readonly users: UsersService,
  ) {}

  async create(userId: string, dto: CreateReturnDto) {
    const order = await this.orders.findDeliveredForUser(userId, dto.orderId);
    if (!order)
      throw new NotFoundException(
        'Chỉ gửi yêu cầu đổi/trả cho đơn đã giao thành công.',
      );
    const deliveredAt = order.deliveredAt ?? order.updatedAt ?? new Date();
    if (Date.now() - deliveredAt.getTime() > RETURN_WINDOW_DAYS * 86_400_000) {
      throw new BadRequestException(
        `Đã quá ${RETURN_WINDOW_DAYS} ngày kể từ khi nhận hàng, không thể đổi/trả.`,
      );
    }
    if (dto.type === 'refund' && !dto.refundAccount) {
      throw new BadRequestException(
        'Vui lòng nhập tài khoản ngân hàng để nhận tiền hoàn.',
      );
    }
    if (
      await this.returns.exists({
        orderId: order._id,
        status: { $in: OPEN_STATUSES },
      })
    ) {
      throw new ConflictException('Đơn hàng đã có yêu cầu đổi/trả đang xử lý.');
    }

    const items = dto.items.map((requested) => {
      const line = order.items.find(
        (item) =>
          item.productId.toString() === requested.productId &&
          item.sku === requested.sku,
      );
      if (!line)
        throw new BadRequestException('Sản phẩm không thuộc đơn hàng.');
      if (requested.quantity > line.quantity)
        throw new BadRequestException(
          `Số lượng đổi/trả của "${line.name}" vượt số đã mua.`,
        );
      return {
        productId: line.productId,
        sku: line.sku,
        name: line.name,
        price: line.price,
        quantity: requested.quantity,
        image: line.image,
      };
    });
    const refundAmount =
      dto.type === 'refund'
        ? items.reduce((sum, item) => sum + item.price * item.quantity, 0)
        : 0;
    const created = await this.returns.create({
      orderId: order._id,
      orderCode: order.code,
      userId: new Types.ObjectId(userId),
      type: dto.type,
      items,
      reason: dto.reason.trim(),
      description: dto.description?.trim(),
      images: dto.images ?? [],
      refundAccount: dto.refundAccount,
      refundAmount,
      status: 'pending',
      history: [
        {
          status: 'pending',
          at: new Date(),
          by: 'customer',
          note: 'Gửi yêu cầu',
        },
      ],
    });
    await this.notifications
      .notifyStaff({
        type: 'return',
        title: 'Yêu cầu đổi/trả mới',
        body: `${order.code}: ${dto.reason}`,
        link: '/admin/returns',
      })
      .catch(() => undefined);
    return created.toObject();
  }

  listMine(userId: string) {
    return this.returns
      .find({ userId: new Types.ObjectId(userId) })
      .sort({ createdAt: -1 })
      .limit(50)
      .lean();
  }

  /** Khách rút yêu cầu khi cửa hàng chưa nhận hàng trả về. */
  async cancelMine(id: string, userId: string) {
    const updated = await this.transition(
      id,
      ['pending', 'approved'],
      'cancelled',
      userId,
      'Khách rút yêu cầu',
      {},
      { userId: new Types.ObjectId(userId) },
    );
    await this.notifications
      .notifyStaff({
        type: 'return',
        title: 'Khách rút yêu cầu đổi/trả',
        body: updated.orderCode,
        link: '/admin/returns',
      })
      .catch(() => undefined);
    return updated;
  }

  async list(query: ReturnsQueryDto) {
    const { page, limit, skip } = parsePagination(query.page, 20, 50, 20);
    const filter: Record<string, unknown> = {};
    if (query.status) filter.status = query.status;
    if (query.search?.trim())
      filter.orderCode = new RegExp(escapeRegex(query.search.trim()), 'i');
    const [data, total] = await Promise.all([
      this.returns
        .find(filter)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      this.returns.countDocuments(filter).exec(),
    ]);
    return { data, total, page, limit };
  }

  /** Duyệt / từ chối (UC31 bước 3–4). Từ chối bắt buộc có lý do. */
  async review(id: string, dto: ReviewReturnDto, actorId: string) {
    if (!dto.approve && !dto.note?.trim())
      throw new BadRequestException('Vui lòng nhập lý do từ chối.');
    const status: ReturnStatus = dto.approve ? 'approved' : 'rejected';
    const updated = await this.transition(
      id,
      ['pending'],
      status,
      actorId,
      dto.note,
      dto.approve ? { adminNote: dto.note } : { rejectReason: dto.note },
    );
    await this.notifyCustomer(
      updated,
      dto.approve
        ? 'Yêu cầu đổi/trả đã được duyệt'
        : 'Yêu cầu đổi/trả bị từ chối',
      dto.approve
        ? `Vui lòng gửi sản phẩm của đơn ${updated.orderCode} về cửa hàng. ${dto.note ?? ''}`.trim()
        : `Lý do: ${dto.note}`,
    );
    return updated;
  }

  /** Đã nhận hàng trả về: cộng tồn kho (nếu bán lại được), tạo yêu cầu hoàn tiền / đổi hàng (UC31 bước 5–7). */
  async receive(id: string, dto: ReceiveReturnDto, actorId: string) {
    const received = await this.transition(
      id,
      ['approved'],
      'received',
      actorId,
      dto.note,
      {
        returnTrackingCode: dto.returnTrackingCode?.trim(),
      },
    );
    if (dto.restock) {
      await this.inventory.releaseForOrder(
        received.items.map((item) => ({
          productId: item.productId.toString(),
          sku: item.sku,
          quantity: item.quantity,
          name: item.name,
        })),
        received.orderCode,
        'return',
        'Nhận hàng đổi/trả',
      );
    }
    if (received.type === 'refund' && (received.refundAmount ?? 0) > 0) {
      await this.refunds.createRequest({
        orderId: received.orderId,
        orderCode: received.orderCode,
        userId: received.userId,
        amount: received.refundAmount!,
        reason: `Trả hàng: ${received.reason}`,
        source: 'return',
        bankAccount: received.refundAccount
          ? {
              bankName: received.refundAccount.bankName ?? '',
              accountNumber: received.refundAccount.accountNumber ?? '',
              accountName: received.refundAccount.accountName ?? '',
            }
          : undefined,
      });
    }
    const completed = await this.transition(
      id,
      ['received'],
      'completed',
      actorId,
      received.type === 'refund'
        ? 'Đã chuyển kế toán hoàn tiền'
        : 'Đã gửi hàng đổi',
    );
    await this.notifyCustomer(
      completed,
      'Cửa hàng đã nhận hàng đổi/trả',
      completed.type === 'refund'
        ? `Tiền hoàn cho đơn ${completed.orderCode} sẽ được chuyển trong 3–5 ngày làm việc.`
        : `Sản phẩm đổi cho đơn ${completed.orderCode} sẽ được gửi tới bạn sớm.`,
    );
    return completed;
  }

  private async transition(
    id: string,
    from: ReturnStatus[],
    to: ReturnStatus,
    actorId: string,
    note: string | undefined,
    set: Record<string, unknown> = {},
    owner: { userId?: Types.ObjectId } = {},
  ) {
    if (!isValidObjectId(id))
      throw new NotFoundException('Không tìm thấy yêu cầu');
    const [actor] = await this.users.findContacts([actorId]);
    const updated = await this.returns
      .findOneAndUpdate(
        { _id: id, ...owner, status: { $in: from } },
        {
          $set: { status: to, ...set },
          $push: {
            history: {
              status: to,
              at: new Date(),
              by: actor?.name ?? 'Quản trị viên',
              note,
            },
          },
        },
        { new: true },
      )
      .lean();
    if (!updated) {
      if (!(await this.returns.exists({ _id: id, ...owner })))
        throw new NotFoundException('Không tìm thấy yêu cầu');
      throw new ConflictException('Yêu cầu đã được xử lý ở bước khác.');
    }
    return updated;
  }

  private notifyCustomer(
    request: { userId: Types.ObjectId; orderId: Types.ObjectId },
    title: string,
    body: string,
  ) {
    return this.notifications
      .notifyUser(request.userId, {
        type: 'return',
        title,
        body,
        link: '/tai-khoan/doi-tra',
      })
      .catch(() => undefined);
  }
}
