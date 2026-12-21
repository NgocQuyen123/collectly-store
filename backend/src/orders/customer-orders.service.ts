import {
  BadRequestException,
  ConflictException,
  HttpException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { isValidObjectId, Model, Types } from 'mongoose';
import { CartService } from '../cart/cart.service';
import { RefundsService } from '../refunds/refunds.service';
import { parsePagination } from '../common/query/pagination';
import {
  CancelOrderDto,
  CustomerOrdersQueryDto,
} from './dto/customer-order.dto';
import { OrderCancellationService } from './order-cancellation.service';
import { withoutCosts } from './order-costs';
import {
  CUSTOMER_CANCELLABLE,
  EDITABLE_STATUSES,
  ORDER_STATUS_LABELS,
} from './order-status';
import { Order, OrderDocument } from './schemas/order.schema';

const RETURN_WINDOW_DAYS = 7;
const CUSTOMER_HIDDEN_FIELDS =
  '-metadata -sepayTransactionId -manualReviewReason -codRemittance -items.costPrice';
/** Trường của dòng hàng khách được xem (không có giá vốn). */
const CUSTOMER_ITEM_FIELDS =
  'items.productId items.sku items.name items.price items.quantity items.weight items.color items.storage items.image';

/** Đơn hàng của tôi (UC16, UC17): danh sách, chi tiết + hành trình, tự huỷ. */
@Injectable()
export class CustomerOrdersService {
  constructor(
    @InjectModel(Order.name) private readonly orders: Model<OrderDocument>,
    private readonly cancellation: OrderCancellationService,
    private readonly cart: CartService,
    private readonly refunds: RefundsService,
  ) {}

  /**
   * Mua lại: đưa các dòng của đơn cũ vào giỏ theo giá và tồn kho hiện tại.
   * Sản phẩm ngừng bán / hết hàng được bỏ qua và báo lại cho khách.
   */
  async reorder(userId: string, id: string) {
    const order = await this.findMine(userId, id);
    let added = 0;
    const skipped: string[] = [];
    const limited: string[] = [];
    // Tuần tự vì mỗi lần thêm đều ghi vào cùng một giỏ.
    for (const item of order.items) {
      try {
        const cart = await this.cart.addItem(userId, {
          productId: item.productId.toString(),
          sku: item.sku,
          quantity: item.quantity,
        });
        added += 1;
        if (cart.notice) limited.push(item.name);
      } catch (error) {
        if (!(error instanceof HttpException)) throw error;
        skipped.push(item.name);
      }
    }
    return { added, skipped, limited };
  }

  async list(userId: string, query: CustomerOrdersQueryDto) {
    const { page, limit, skip } = parsePagination(query.page, 10, 30, 10);
    const filter: Record<string, unknown> = {
      userId: new Types.ObjectId(userId),
    };
    if (query.status) filter.status = query.status;
    const [data, total, counts] = await Promise.all([
      this.orders
        .find(filter)
        .select(
          `code ${CUSTOMER_ITEM_FIELDS} totalPrice status paymentMethod paymentStatus createdAt expiresAt`,
        )
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      this.orders.countDocuments(filter).exec(),
      this.orders.aggregate<{ _id: string; count: number }>([
        { $match: { userId: new Types.ObjectId(userId) } },
        { $group: { _id: '$status', count: { $sum: 1 } } },
      ]),
    ]);
    return {
      data: data.map((order) => ({
        ...order,
        statusLabel: ORDER_STATUS_LABELS[order.status],
      })),
      total,
      page,
      limit,
      counts: Object.fromEntries(counts.map((row) => [row._id, row.count])),
    };
  }

  async detail(userId: string, id: string) {
    const order = await this.findMine(userId, id);
    const returnRefund = await this.refunds.returnSummary(order._id);
    const deliveredAt = order.deliveredAt;
    const returnDeadline = deliveredAt
      ? new Date(deliveredAt.getTime() + RETURN_WINDOW_DAYS * 86_400_000)
      : undefined;
    return {
      ...order,
      returnRefund,
      statusLabel: ORDER_STATUS_LABELS[order.status],
      canCancel: CUSTOMER_CANCELLABLE.includes(order.status),
      canEdit: EDITABLE_STATUSES.includes(order.status),
      canPay:
        order.status === 'awaiting_payment' &&
        order.paymentStatus === 'pending',
      canReview: order.status === 'delivered',
      canReturn:
        order.status === 'delivered' &&
        !returnRefund &&
        Boolean(returnDeadline && returnDeadline > new Date()),
      returnDeadline,
    };
  }

  async cancel(userId: string, id: string, dto: CancelOrderDto) {
    const order = await this.findMine(userId, id);
    if (!CUSTOMER_CANCELLABLE.includes(order.status)) {
      throw new ConflictException(
        'Đơn hàng đã bàn giao cho đơn vị vận chuyển, không thể huỷ. Vui lòng liên hệ cửa hàng.',
      );
    }
    const paid =
      order.paymentMethod === 'bank' &&
      (order.paymentStatus === 'paid' || (order.receivedAmount ?? 0) > 0);
    if (paid && !dto.refundAccount) {
      throw new BadRequestException(
        'Vui lòng nhập tài khoản ngân hàng để nhận tiền hoàn.',
      );
    }
    const cancelled = await this.cancellation.cancel(
      { _id: order._id, userId: new Types.ObjectId(userId) },
      {
        by: 'customer',
        reason: dto.reason.trim(),
        allowedFrom: CUSTOMER_CANCELLABLE,
        refundAccount: dto.refundAccount,
      },
    );
    return withoutCosts(cancelled);
  }

  private async findMine(userId: string, id: string) {
    if (!isValidObjectId(id))
      throw new NotFoundException('Không tìm thấy đơn hàng.');
    const order = await this.orders
      .findOne({ _id: id, userId: new Types.ObjectId(userId) })
      .select(CUSTOMER_HIDDEN_FIELDS)
      .lean();
    if (!order) throw new NotFoundException('Không tìm thấy đơn hàng.');
    return order;
  }
}
