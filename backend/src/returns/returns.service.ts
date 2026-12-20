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
import { UsersService } from '../users/users.service';
import { ReturnRefundService } from './return-refund.service';
import { ReturnSubmissionService } from './return-submission.service';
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

/** Đổi/trả hàng: khách gửi yêu cầu trong 7 ngày (UC19), admin duyệt / nhận hàng / hoàn tiền (UC31). */
@Injectable()
export class ReturnsService {
  constructor(
    @InjectModel(ReturnRequest.name)
    private readonly returns: Model<ReturnRequestDocument>,
    private readonly submission: ReturnSubmissionService,
    private readonly inventory: InventoryService,
    private readonly returnRefund: ReturnRefundService,
    private readonly notifications: NotificationsService,
    private readonly users: UsersService,
  ) {}

  create(userId: string, dto: CreateReturnDto) {
    return this.submission.create(userId, dto);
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
      ['pending'],
      'cancelled',
      userId,
      'Khách rút yêu cầu',
      {},
      { userId: new Types.ObjectId(userId) },
    );
    await this.notifications
      .notifyStaff({
        type: 'return',
        title: 'Khách rút yêu cầu trả hàng',
        body: updated.orderCode,
        link: '/admin/returns',
      })
      .catch(() => undefined);
    return updated;
  }

  /** Số yêu cầu trả hàng đang chờ duyệt (huy hiệu ở menu quản trị). */
  async countPending() {
    return this.returns.countDocuments({ status: 'pending' }).exec();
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
    const current = isValidObjectId(id)
      ? await this.returns.findById(id).lean()
      : null;
    if (
      dto.approve &&
      current?.status === 'approved' &&
      current.type === 'refund'
    ) {
      await this.returnRefund.queue(current);
      return current;
    }
    if (
      dto.approve &&
      current?.status === 'pending' &&
      current.type === 'refund'
    )
      await this.returnRefund.prepare(current);
    const updated = await this.transition(
      id,
      ['pending'],
      status,
      actorId,
      dto.note,
      dto.approve ? { adminNote: dto.note } : { rejectReason: dto.note },
    );
    if (dto.approve && updated.type === 'refund')
      await this.returnRefund.queue(updated);
    await this.notifyCustomer(
      updated,
      dto.approve
        ? 'Yêu cầu trả hàng đã được duyệt'
        : 'Yêu cầu trả hàng bị từ chối',
      dto.approve
        ? `Vui lòng gửi sản phẩm của đơn ${updated.orderCode} về cửa hàng. ${dto.note ?? ''}`.trim()
        : `Lý do: ${dto.note}`,
    );
    return updated;
  }

  /** Đã nhận hàng trả về: cộng tồn kho (nếu bán lại được), tạo yêu cầu hoàn tiền / đổi hàng (UC31 bước 5–7). */
  async receive(id: string, dto: ReceiveReturnDto, actorId: string) {
    const request = isValidObjectId(id)
      ? await this.returns.findById(id).lean()
      : null;
    if (request?.status === 'approved' && request.type === 'refund')
      await this.returnRefund.queue(request);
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
        'Nhận hàng trả về',
      );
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
      'Cửa hàng đã nhận hàng trả về',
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
          ...(to === 'rejected' || to === 'cancelled'
            ? { $unset: { activeOrderId: 1 } }
            : {}),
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
