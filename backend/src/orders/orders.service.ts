import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectModel } from '@nestjs/mongoose';
import { isValidObjectId, Model, Types } from 'mongoose';
import { OrderCodeService } from './order-code.service';
import { OrderItemsService } from './order-items.service';
import { OrderReconciliationService } from './order-reconciliation.service';
import { OrderShippingQuoteService } from './order-shipping-quote.service';
import {
  CreateOrderInput,
  OrderPaymentSummary,
  PaymentMethod,
  PreparePaymentInput,
} from './orders.types';
import { Order, OrderDocument } from './schemas/order.schema';

const DEFAULT_EXPIRE_MINUTES = 15;

/**
 * Use case chính của đơn hàng phía khách: tạo đơn, cấp (lại) mã thanh toán, tra trạng thái.
 * Kiểm kho/tính tiền → `OrderItemsService`; mã đơn → `OrderCodeService`;
 * đối soát/đổi trạng thái thanh toán → `OrderReconciliationService`.
 */
@Injectable()
export class OrdersService {
  constructor(
    @InjectModel(Order.name) private readonly orders: Model<OrderDocument>,
    private readonly orderItems: OrderItemsService,
    private readonly shippingQuote: OrderShippingQuoteService,
    private readonly orderCodes: OrderCodeService,
    private readonly reconciliation: OrderReconciliationService,
    private readonly config: ConfigService,
  ) {}

  private get expirationMinutes() {
    const value = Number(
      this.config.get<string>('ORDER_EXPIRE_MINUTES') || DEFAULT_EXPIRE_MINUTES,
    );
    return Number.isInteger(value) && value > 0
      ? value
      : DEFAULT_EXPIRE_MINUTES;
  }

  /** Tạo đơn mới từ giỏ hàng: kiểm tồn kho, tính tiền và phí ship phía server. */
  async create(
    input: CreateOrderInput,
    userId: string,
  ): Promise<OrderPaymentSummary> {
    const { orderItems, subtotal, totalQuantity } = await this.orderItems.build(
      input.items,
    );

    const { paymentMethod } = input;
    const { shippingFee, shippingInfo, resolvedIds } =
      await this.shippingQuote.resolve(
        input.shipping,
        input.shippingAddress,
        subtotal,
        totalQuantity,
        paymentMethod,
      );

    const totalPrice = subtotal + shippingFee;
    const codAmount = paymentMethod === 'cod' ? subtotal : 0;
    if (!Number.isSafeInteger(totalPrice)) {
      throw new ConflictException('Tổng tiền đơn hàng vượt giới hạn.');
    }

    const expiresAt = this.makeExpiresAt(paymentMethod, new Date());
    const address = input.shippingAddress;
    const baseOrder = {
      userId: new Types.ObjectId(userId),
      items: orderItems,
      shippingAddress: {
        receiver: address.receiver.trim(),
        phone: address.phone.trim(),
        detail: address.detail.trim(),
        provinceId: resolvedIds?.provinceId ?? address.provinceId,
        provinceName: address.provinceName?.trim(),
        districtId: resolvedIds?.districtId ?? address.districtId,
        wardId: resolvedIds?.wardId ?? address.wardId,
        wardName: address.wardName?.trim(),
      },
      subtotal,
      shippingFee,
      codAmount,
      ...(shippingInfo ? { shipping: shippingInfo } : {}),
      totalPrice,
      status: 'pending',
      paymentMethod,
      paymentStatus: 'pending' as const,
      source: input.source?.trim(),
      metadata: input.metadata,
      ...(expiresAt ? { expiresAt } : {}),
    };

    const code = await this.orderCodes.saveWithUniqueCode(async (candidate) => {
      await this.orders.create({ ...baseOrder, code: candidate });
    });
    return {
      paymentMethod,
      code,
      subtotal,
      shippingFee,
      codAmount,
      amount: totalPrice,
      expiresAt,
      shipping: shippingInfo,
    };
  }

  /** Cấp lại mã thanh toán cho đơn đã có của chính người dùng. */
  async preparePayment(
    orderId: string,
    userId: string,
    input: PreparePaymentInput,
  ): Promise<OrderPaymentSummary> {
    if (!isValidObjectId(orderId))
      throw new NotFoundException('Không tìm thấy đơn hàng.');
    const order = await this.orders
      .findOne({ _id: orderId, userId: new Types.ObjectId(userId) })
      .exec();
    if (!order) throw new NotFoundException('Không tìm thấy đơn hàng.');
    if (order.status !== 'pending' || order.paymentStatus === 'paid') {
      throw new ConflictException('Đơn hàng không còn chờ thanh toán.');
    }
    if (order.manualReview) {
      throw new ConflictException('Đơn hàng đang chờ admin đối soát thủ công.');
    }

    const subtotal = order.subtotal ?? order.totalPrice;
    const shippingFee = order.shippingFee ?? 0;
    const { paymentMethod } = input;
    const now = new Date();

    // Mã chuyển khoản cũ còn hạn thì dùng lại để QR khách đã quét vẫn hợp lệ.
    if (
      paymentMethod === 'bank' &&
      order.paymentMethod === 'bank' &&
      order.paymentStatus === 'pending' &&
      order.code &&
      order.expiresAt &&
      order.expiresAt > now
    ) {
      return {
        paymentMethod: 'bank',
        code: order.code,
        subtotal,
        shippingFee,
        codAmount: 0,
        amount: order.totalPrice,
        expiresAt: order.expiresAt,
        shipping: order.shipping,
      };
    }

    const expiresAt = this.makeExpiresAt(paymentMethod, now);
    const codAmount = paymentMethod === 'cod' ? subtotal : 0;
    const code = await this.orderCodes.saveWithUniqueCode(async (candidate) => {
      order.code = candidate;
      order.paymentMethod = paymentMethod;
      order.paymentStatus = 'pending';
      order.codAmount = codAmount;
      order.expiresAt = expiresAt;
      order.source = input.source?.trim() || order.source;
      if (input.metadata) order.metadata = input.metadata;
      await order.save();
    });
    return {
      paymentMethod,
      code,
      subtotal,
      shippingFee,
      codAmount,
      amount: order.totalPrice,
      expiresAt,
      shipping: order.shipping,
    };
  }

  /** Trạng thái thanh toán công khai theo mã đơn; tự chuyển sang expired khi quá hạn. */
  async getPaymentStatus(code: string) {
    if (!this.orderCodes.isValid(code)) return { status: 'not_found' as const };
    const order = await this.orders
      .findOne({ code }, { paymentStatus: 1, expiresAt: 1 })
      .lean();
    if (!order) return { status: 'not_found' as const };

    if (
      order.paymentStatus === 'pending' &&
      order.expiresAt &&
      order.expiresAt <= new Date()
    ) {
      await this.reconciliation.expireIfOverdue(order._id);
      return { status: 'expired' as const };
    }
    return { status: order.paymentStatus || 'not_found' };
  }

  private makeExpiresAt(paymentMethod: PaymentMethod, now: Date) {
    return paymentMethod === 'bank'
      ? new Date(now.getTime() + this.expirationMinutes * 60_000)
      : undefined;
  }
}
