import { BadRequestException, Injectable, Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { InventoryService } from '../inventory/inventory.service';
import { NotificationsService } from '../notifications/notifications.service';
import { ProductAdminService } from '../products/product-admin.service';
import { StoreSettingsService } from '../settings/store-settings.service';
import { CustomerAccountsService } from '../users/customer-accounts.service';
import { UsersService } from '../users/users.service';
import {
  CreateManualOrderDto,
  ManualOrderQuoteDto,
} from './dto/manual-order.dto';
import {
  CHANNEL_LABELS,
  initialManualStatus,
  manualOrderTotals,
} from './manual-order';
import { OrderCodeService } from './order-code.service';
import { withoutCosts } from './order-costs';
import { orderPlacedEmail } from './order-emails';
import { OrderNotifierService } from './order-notifier.service';
import { OrderPricingService } from './order-pricing.service';
import { Order, OrderDocument } from './schemas/order.schema';

const money = (value: number) => `${value.toLocaleString('vi-VN')}đ`;

/**
 * Nhân viên tạo đơn hộ khách (gọi điện, Zalo, Facebook, mua tại quầy):
 * tính tiền như đơn web (giá hiện tại, kiểm tồn kho), cho giảm giá thêm / ghi đè phí ship, trừ kho nguyên tử.
 */
@Injectable()
export class OrderManualService {
  private readonly logger = new Logger(OrderManualService.name);

  constructor(
    @InjectModel(Order.name) private readonly orders: Model<OrderDocument>,
    private readonly pricing: OrderPricingService,
    private readonly orderCodes: OrderCodeService,
    private readonly inventory: InventoryService,
    private readonly customers: CustomerAccountsService,
    private readonly users: UsersService,
    private readonly notifications: NotificationsService,
    private readonly notifier: OrderNotifierService,
    private readonly settings: StoreSettingsService,
    private readonly productAdmin: ProductAdminService,
  ) {}

  /** Tìm khách có sẵn theo tên / SĐT / email. */
  searchCustomers(term: string) {
    return this.customers.search(term);
  }

  /** Tìm phiên bản đang bán theo tên / SKU để thêm vào đơn (nhân viên chỉ có quyền đơn hàng vẫn dùng được). */
  searchProducts(term: string) {
    return this.productAdmin.searchVariants(term);
  }

  /** Xem trước tiền (trang tạo đơn gọi mỗi khi đổi sản phẩm / địa chỉ / giảm giá). */
  async quote(dto: ManualOrderQuoteDto, actorId: string) {
    const { pricing, ...preview } = await this.price(dto, actorId);
    return { ...preview, totalWeight: pricing.totalWeight };
  }

  /** Tính tiền đơn tạo tay; `pricing` (dòng trừ kho, mã địa giới đã tra) chỉ dùng nội bộ khi tạo đơn. */
  private async price(dto: ManualOrderQuoteDto, actorId: string) {
    const pickup = dto.deliveryMethod === 'pickup';
    const pricing = await this.pricing.quote(
      {
        items: dto.items,
        shippingAddress: pickup ? undefined : dto.shippingAddress,
        paymentMethod: dto.paymentMethod,
      },
      actorId,
    );
    const totals = manualOrderTotals({
      subtotal: pricing.subtotal,
      discount: dto.discount,
      quotedShippingFee: pricing.shippingFee,
      shippingFeeOverride: dto.shippingFee,
      pickup,
    });
    return {
      items: pricing.orderItems,
      subtotal: pricing.subtotal,
      quotedShippingFee: pickup ? 0 : pricing.shippingFee,
      shippingFeeSource: pricing.shipping.source,
      shippingRule: pricing.shippingRule,
      ...totals,
      pricing,
    };
  }

  async create(dto: CreateManualOrderDto, actorId: string) {
    const pickup = dto.deliveryMethod === 'pickup';
    if (!pickup && !dto.shippingAddress)
      throw new BadRequestException('Vui lòng nhập địa chỉ giao hàng.');
    const customer = dto.customerId
      ? await this.customers.findCustomer(dto.customerId)
      : dto.customer
        ? await this.customers.findOrCreate(dto.customer)
        : null;
    if (!customer)
      throw new BadRequestException('Vui lòng chọn hoặc nhập khách hàng.');
    const contactPhone = customer.phone || dto.customer?.phone?.trim() || '';
    if (pickup && !contactPhone)
      throw new BadRequestException('Vui lòng nhập SĐT liên hệ của khách.');

    const quote = await this.price(dto, actorId);
    const { pricing } = quote;
    const [actor] = await this.users.findContacts([actorId]);
    const actorName = actor?.name ?? 'Nhân viên';
    const now = new Date();
    const status = initialManualStatus(dto);
    const paid = dto.paid;
    const expiresAt =
      status === 'awaiting_payment'
        ? new Date(
            now.getTime() +
              (await this.settings.get()).orderExpireMinutes * 60_000,
          )
        : undefined;
    const costs = await this.inventory.costsFor(
      pricing.orderItems.map((item) => item.sku),
    );
    const address = dto.shippingAddress;
    const ids = pricing.shipping.resolvedIds;
    const orderId = new Types.ObjectId();
    const baseOrder = {
      _id: orderId,
      userId: new Types.ObjectId(customer._id.toString()),
      items: pricing.orderItems.map((item) => ({
        ...item,
        costPrice: costs.get(item.sku),
      })),
      shippingAddress:
        pickup || !address
          ? {
              receiver: customer.name,
              phone: contactPhone,
              detail: 'Nhận tại cửa hàng',
            }
          : {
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
      discount: quote.discount,
      shippingFee: quote.shippingFee,
      shippingFeeOriginal: pickup ? 0 : pricing.shippingFeeOriginal,
      shippingDiscount: pickup
        ? 0
        : Math.max(0, pricing.shippingFeeOriginal - quote.shippingFee),
      shippingFeeSource: pricing.shipping.source,
      totalWeight: pricing.totalWeight,
      stockReserved: true,
      codAmount: dto.paymentMethod === 'cod' && !paid ? quote.total : 0,
      ...(pricing.shipping.shippingInfo && !pickup
        ? { shipping: pricing.shipping.shippingInfo }
        : {}),
      totalPrice: quote.total,
      status,
      statusHistory: [
        {
          status,
          at: now,
          by: actorName,
          note: `Tạo đơn thủ công — ${CHANNEL_LABELS[dto.channel] ?? dto.channel}`,
        },
      ],
      paymentMethod: dto.paymentMethod,
      paymentStatus: paid ? ('paid' as const) : ('pending' as const),
      ...(paid ? { paidAt: now, receivedAmount: quote.total } : {}),
      ...(status === 'confirmed' ? { confirmedAt: now } : {}),
      note: dto.note?.trim() || undefined,
      channel: dto.channel,
      deliveryMethod: dto.deliveryMethod,
      createdBy: actorName,
      ...(expiresAt ? { expiresAt } : {}),
    };

    const code = await this.orderCodes.saveWithUniqueCode(async (candidate) => {
      await this.orders.create({ ...baseOrder, code: candidate });
    });
    try {
      await this.inventory.reserveForOrder(pricing.stockLines, code);
    } catch (error) {
      await this.orders.deleteOne({ _id: orderId });
      throw error;
    }
    void this.notifyCustomer(orderId, customer._id.toString(), code);
    const created = await this.orders.findById(orderId).lean();
    return created ? withoutCosts(created) : created;
  }

  private async notifyCustomer(
    orderId: Types.ObjectId,
    userId: string,
    code: string,
  ) {
    try {
      const order = await this.orders.findById(orderId).lean();
      if (!order) return;
      await this.notifications.notifyUser(
        userId,
        {
          type: 'order',
          title: `Cửa hàng đã tạo đơn ${code} cho bạn`,
          body: `Tổng tiền ${money(order.totalPrice)}.`,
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
              paymentMethod: order.paymentMethod,
            },
            this.notifier.link(orderId.toString()),
          ),
      );
    } catch (error) {
      this.logger.warn(
        `Could not notify manual order ${code}: ${error instanceof Error ? error.message : String(error)}`,
      );
    }
  }
}
