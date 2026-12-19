import { BadRequestException, Injectable, Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { CartService } from '../cart/cart.service';
import { CouponsService } from '../coupons/coupons.service';
import { InventoryService } from '../inventory/inventory.service';
import { StoreSettingsService } from '../settings/store-settings.service';
import { UsersService } from '../users/users.service';
import { QuoteOrderDto } from './dto/order-input.dto';
import { OrderCodeService } from './order-code.service';
import { orderPlacedEmail } from './order-emails';
import { OrderNotifierService } from './order-notifier.service';
import { OrderPaymentService } from './order-payment.service';
import { OrderPricingService } from './order-pricing.service';
import type { OrderStatus } from './order-status';
import {
  CreateOrderInput,
  OrderPaymentSummary,
  PaymentMethod,
  PreparePaymentInput,
} from './orders.types';
import { Order, OrderDocument } from './schemas/order.schema';
import { NotificationsService } from '../notifications/notifications.service';

const DEFAULT_EXPIRE_MINUTES = 30;
const money = (value: number) => `${value.toLocaleString('vi-VN')}đ`;

/**
 * Use case đặt hàng phía khách (UC14, UC15): xem trước tiền, tạo đơn, cấp (lại) mã thanh toán, tra trạng thái.
 * Tính tiền → `OrderPricingService`; trừ kho → `InventoryService`; mã giảm giá → `CouponsService`.
 */
@Injectable()
export class OrdersService {
  private readonly logger = new Logger(OrdersService.name);

  constructor(
    @InjectModel(Order.name) private readonly orders: Model<OrderDocument>,
    private readonly pricing: OrderPricingService,
    private readonly orderCodes: OrderCodeService,
    private readonly inventory: InventoryService,
    private readonly coupons: CouponsService,
    private readonly cart: CartService,
    private readonly users: UsersService,
    private readonly notifier: OrderNotifierService,
    private readonly notifications: NotificationsService,
    private readonly settings: StoreSettingsService,
    private readonly payment: OrderPaymentService,
  ) {}

  /** Thời gian giữ đơn chuyển khoản (phút), admin chỉnh trong Cài đặt. */
  private async expirationMinutes() {
    const { orderExpireMinutes } = await this.settings.get();
    return orderExpireMinutes || DEFAULT_EXPIRE_MINUTES;
  }

  /** Xem trước tiền đơn ở trang thanh toán. */
  async quote(dto: QuoteOrderDto, userId: string) {
    const pricing = await this.pricing.quote(dto, userId);
    return {
      items: pricing.orderItems,
      subtotal: pricing.subtotal,
      totalWeight: pricing.totalWeight,
      coupon: pricing.coupon,
      discount: pricing.discount,
      shippingFeeOriginal: pricing.shippingFeeOriginal,
      shippingDiscount: pricing.shippingDiscount,
      shippingFee: pricing.shippingFee,
      shippingFeeSource: pricing.shipping.source,
      shippingRule: pricing.shippingRule,
      shipping: pricing.shipping.shippingInfo,
      total: pricing.total,
    };
  }

  /** Đặt hàng: tính lại tiền phía server, giữ mã giảm giá, trừ tồn kho nguyên tử; lỗi giữa chừng thì hoàn lại. */
  async create(
    input: CreateOrderInput,
    userId: string,
  ): Promise<OrderPaymentSummary> {
    await this.users.assertCanOrder(userId);
    const { paymentMethod } = input;
    const pricing = await this.pricing.quote(
      {
        items: input.items,
        shippingAddress: input.shippingAddress,
        paymentMethod,
        serviceCode: input.shipping?.orderService,
        couponCode: input.couponCode,
      },
      userId,
    );
    if (pricing.coupon?.error)
      throw new BadRequestException(pricing.coupon.error);

    const now = new Date();
    const expiresAt =
      paymentMethod === 'bank'
        ? new Date(now.getTime() + (await this.expirationMinutes()) * 60_000)
        : undefined;
    const initialStatus: OrderStatus =
      paymentMethod === 'bank' ? 'awaiting_payment' : 'pending';
    const address = input.shippingAddress;
    const ids = pricing.shipping.resolvedIds;
    const orderId = new Types.ObjectId();
    const costs = await this.inventory.costsFor(
      pricing.orderItems.map((item) => item.sku),
    );
    const baseOrder = {
      _id: orderId,
      userId: new Types.ObjectId(userId),
      items: pricing.orderItems.map((item) => ({
        ...item,
        costPrice: costs.get(item.sku),
      })),
      shippingAddress: {
        receiver: address.receiver.trim(),
        phone: address.phone.trim(),
        detail: address.detail.trim(),
        provinceId: ids?.provinceId ?? address.provinceId,
        provinceName: address.provinceName?.trim(),
        districtId: ids?.districtId ?? address.districtId,
        wardId: ids?.wardId ?? address.wardId,
        wardName: address.wardName?.trim(),
      },
      subtotal: pricing.subtotal,
      discount: pricing.discount,
      couponCode: pricing.discount > 0 ? pricing.coupon?.code : undefined,
      shippingFee: pricing.shippingFee,
      shippingFeeOriginal: pricing.shippingFeeOriginal,
      shippingDiscount: pricing.shippingDiscount,
      shippingRuleId: pricing.shippingRule?.id,
      shippingRuleName: pricing.shippingRule?.name,
      shippingFeeSource: pricing.shipping.source,
      totalWeight: pricing.totalWeight,
      stockReserved: true,
      codAmount: paymentMethod === 'cod' ? pricing.total : 0,
      ...(pricing.shipping.shippingInfo
        ? { shipping: pricing.shipping.shippingInfo }
        : {}),
      totalPrice: pricing.total,
      status: initialStatus,
      statusHistory: [
        { status: initialStatus, at: now, by: 'customer', note: 'Đặt hàng' },
      ],
      paymentMethod,
      paymentStatus: 'pending' as const,
      note: input.note?.trim() || undefined,
      source: input.source?.trim(),
      metadata: input.metadata,
      ...(expiresAt ? { expiresAt } : {}),
    };

    const code = await this.orderCodes.saveWithUniqueCode(async (candidate) => {
      await this.orders.create({ ...baseOrder, code: candidate });
    });

    try {
      if (baseOrder.couponCode) {
        await this.coupons.redeem(
          baseOrder.couponCode,
          userId,
          pricing.subtotal,
          { id: orderId, code },
        );
      }
      await this.inventory.reserveForOrder(pricing.stockLines, code);
    } catch (error) {
      // Hoàn tác: trả lượt mã giảm giá, xoá đơn chưa hoàn tất (tồn kho đã tự hoàn trong decrease()).
      await this.coupons.release(orderId).catch(() => undefined);
      await this.orders.deleteOne({ _id: orderId });
      throw error;
    }

    await this.cart
      .removeOrdered(userId, pricing.stockLines)
      .catch(() => undefined);
    void this.afterPlaced(orderId, userId, code, paymentMethod, pricing.total);

    return {
      orderId: orderId.toString(),
      paymentMethod,
      code,
      subtotal: pricing.subtotal,
      discount: pricing.discount,
      shippingFee: pricing.shippingFee,
      codAmount: baseOrder.codAmount,
      amount: pricing.total,
      expiresAt,
      shipping: pricing.shipping.shippingInfo,
    };
  }

  /** Lấy lại thông tin thanh toán / đổi phương thức (UC15) — xem `OrderPaymentService`. */
  preparePayment(orderId: string, userId: string, input: PreparePaymentInput) {
    return this.payment.preparePayment(orderId, userId, input);
  }

  /** Trạng thái thanh toán công khai theo mã đơn. */
  getPaymentStatus(code: string) {
    return this.payment.getPaymentStatus(code);
  }

  private async afterPlaced(
    orderId: Types.ObjectId,
    userId: string,
    code: string,
    paymentMethod: PaymentMethod,
    total: number,
  ) {
    try {
      const order = await this.orders.findById(orderId).lean();
      if (!order) return;
      const link = this.notifier.link(orderId.toString());
      const minutes = await this.expirationMinutes();
      await this.notifications.notifyUser(
        userId,
        {
          type: 'order',
          title: `Đặt hàng thành công ${code}`,
          body:
            paymentMethod === 'bank'
              ? `Vui lòng chuyển khoản ${money(total)} trong ${minutes} phút để giữ đơn.`
              : `Đơn ${money(total)} đang chờ cửa hàng xác nhận.`,
          link: `/tai-khoan/don-hang/${orderId.toString()}`,
          image: order.items[0]?.image,
        },
        (to) =>
          orderPlacedEmail(
            to,
            {
              code,
              items: order.items,
              subtotal: order.subtotal ?? 0,
              discount: order.discount ?? 0,
              shippingFee: order.shippingFee ?? 0,
              totalPrice: order.totalPrice,
              paymentMethod,
            },
            link,
          ),
      );
      await this.notifier.notifyStaff(
        'Đơn hàng mới',
        `${code} — ${money(total)} (${paymentMethod === 'cod' ? 'COD' : 'chuyển khoản'})`,
        orderId.toString(),
      );
    } catch (error) {
      this.logger.warn(
        `Could not notify order ${code}: ${error instanceof Error ? error.message : String(error)}`,
      );
    }
  }
}
