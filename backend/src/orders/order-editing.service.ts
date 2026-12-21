import {
  BadRequestException,
  ConflictException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { isValidObjectId, Model, Types } from 'mongoose';
import { InventoryService } from '../inventory/inventory.service';
import { RefundsService } from '../refunds/refunds.service';
import { UsersService } from '../users/users.service';
import { CustomerOrdersService } from './customer-orders.service';
import type {
  AdminEditOrderDto,
  CustomerEditOrderDto,
} from './dto/order-edit.dto';
import {
  type EditMode,
  type EditPlan,
  OrderEditPlannerService,
} from './order-edit-planner.service';
import { itemsWithoutCosts, withoutCosts } from './order-costs';
import { OrderNotifierService } from './order-notifier.service';
import { EDITABLE_STATUSES } from './order-status';
import { OrderWaybillService } from './order-waybill.service';
import { Order, OrderDocument } from './schemas/order.schema';

const money = (value: number) => `${value.toLocaleString('vi-VN')}đ`;

/**
 * Sửa đơn trước khi "Đang giao" (khách: người nhận/địa chỉ/ghi chú; nhân viên: thêm sản phẩm, giảm giá, phí ship).
 * Trừ/hoàn kho phần chênh lệch, huỷ vận đơn nếu đã tạo, đơn đã thanh toán giảm tiền → tạo yêu cầu hoàn tiền.
 */
@Injectable()
export class OrderEditingService {
  private readonly logger = new Logger(OrderEditingService.name);

  constructor(
    @InjectModel(Order.name) private readonly orders: Model<OrderDocument>,
    private readonly planner: OrderEditPlannerService,
    private readonly inventory: InventoryService,
    private readonly waybills: OrderWaybillService,
    private readonly refunds: RefundsService,
    private readonly notifier: OrderNotifierService,
    private readonly users: UsersService,
    private readonly customerOrders: CustomerOrdersService,
  ) {}

  async previewByAdmin(id: string, dto: AdminEditOrderDto) {
    const order = await this.load({ _id: id }, id);
    return summary(await this.planner.plan(order, dto, 'admin'), true);
  }

  async editByAdmin(id: string, dto: AdminEditOrderDto, actorId: string) {
    const order = await this.load({ _id: id }, id);
    const plan = await this.planner.plan(order, dto, 'admin');
    const updated = await this.apply(order, plan, 'admin', actorId, dto.reason);
    const code = updated.code ?? '';
    const body = [
      `Cửa hàng đã cập nhật ${plan.changes.join(', ')} của đơn ${code}.`,
      plan.total !== plan.oldTotal
        ? `Tổng tiền mới: ${money(plan.total)}.`
        : '',
      plan.refund > 0 ? `Bạn sẽ được hoàn ${money(plan.refund)}.` : '',
    ]
      .filter(Boolean)
      .join(' ');
    await this.notifier
      .notify(updated, 'Đơn hàng đã được cập nhật', body, {
        email: plan.total !== plan.oldTotal,
      })
      .catch(() => undefined);
    return { order: withoutCosts(updated), ...summary(plan, true) };
  }

  async previewByCustomer(
    id: string,
    userId: string,
    dto: CustomerEditOrderDto,
  ) {
    const order = await this.load(this.mine(id, userId), id);
    return summary(
      await this.planner.plan(order, customerInput(dto), 'customer'),
      false,
    );
  }

  async editByCustomer(id: string, userId: string, dto: CustomerEditOrderDto) {
    const order = await this.load(this.mine(id, userId), id);
    const plan = await this.planner.plan(order, customerInput(dto), 'customer');
    const updated = await this.apply(order, plan, 'customer', userId);
    await this.notifier
      .notifyStaff(
        'Khách sửa thông tin đơn',
        `${updated.code}: ${plan.changes.join(', ')}${plan.cancelWaybill ? ' — vận đơn đã huỷ, cần tạo lại' : ''}`,
        updated._id.toString(),
      )
      .catch(() => undefined);
    return {
      order: await this.customerOrders.detail(userId, id),
      ...summary(plan, false),
    };
  }

  private async apply(
    order: Order & { _id: Types.ObjectId },
    plan: EditPlan,
    mode: EditMode,
    actorId: string,
    reason?: string,
  ) {
    if (!plan.changes.length)
      throw new BadRequestException('Không có thay đổi nào.');
    const code = order.code ?? order._id.toString();
    const tracksStock = order.stockReserved !== false;
    const reserved = tracksStock && plan.reserve.length > 0;
    if (reserved)
      await this.inventory.reserveForOrder(
        plan.reserve,
        code,
        'Sửa đơn: thêm hàng',
      );

    let updated: (Order & { _id: Types.ObjectId }) | null = null;
    try {
      let token = order.updatedAt;
      let status = order.status;
      if (plan.cancelWaybill) {
        const cancelled = await this.waybills.cancel(
          order._id.toString(),
          'Sửa thông tin đơn hàng',
          actorId,
        );
        if (
          cancelled.paymentStatus !== order.paymentStatus ||
          cancelled.totalPrice !== order.totalPrice
        )
          throw new ConflictException(
            'Đơn hàng vừa thay đổi, vui lòng tải lại.',
          );
        token = cancelled.updatedAt;
        status = cancelled.status;
      }
      const actorName = await this.actorName(actorId, mode);
      const note = `${mode === 'customer' ? 'Khách sửa' : 'Sửa đơn'}: ${plan.changes.join(', ')}${reason?.trim() ? ` — ${reason.trim()}` : ''}`;
      updated = await this.orders
        .findOneAndUpdate(
          {
            _id: order._id,
            status: { $in: EDITABLE_STATUSES },
            updatedAt: token,
          },
          {
            $set: plan.set,
            ...(Object.keys(plan.unset).length ? { $unset: plan.unset } : {}),
            $push: {
              statusHistory: { status, at: new Date(), by: actorName, note },
            },
          },
          { new: true },
        )
        .lean();
      if (!updated)
        throw new ConflictException(
          'Đơn hàng vừa thay đổi, vui lòng tải lại và thử lại.',
        );
    } catch (error) {
      if (reserved)
        await this.inventory
          .releaseForOrder(
            plan.reserve,
            code,
            'order_cancel',
            'Hoàn tác sửa đơn',
          )
          .catch(() => undefined);
      throw error;
    }

    if (tracksStock && plan.release.length)
      await this.inventory
        .releaseForOrder(
          plan.release,
          code,
          'order_cancel',
          'Sửa đơn: bớt hàng',
        )
        .catch((error: unknown) =>
          this.logger.error(
            `Could not release stock for edited order ${code}: ${error instanceof Error ? error.message : String(error)}`,
          ),
        );
    if (plan.refund > 0)
      await this.refunds.createRequest({
        orderId: order._id,
        orderCode: code,
        userId: order.userId,
        amount: plan.refund,
        reason: `Sửa đơn: tổng tiền giảm từ ${money(plan.oldTotal)} còn ${money(plan.total)}`,
        source: 'adjustment',
        createdBy: await this.actorName(actorId, mode),
      });
    return updated;
  }

  private mine(id: string, userId: string) {
    return { _id: id, userId: new Types.ObjectId(userId) };
  }

  private async load(filter: Record<string, unknown>, id: string) {
    if (!isValidObjectId(id))
      throw new NotFoundException('Không tìm thấy đơn hàng.');
    const order = await this.orders.findOne(filter).lean();
    if (!order) throw new NotFoundException('Không tìm thấy đơn hàng.');
    return order;
  }

  private async actorName(actorId: string, mode: EditMode) {
    const [actor] = await this.users.findContacts([actorId]);
    return (
      actor?.name ?? (mode === 'customer' ? 'Khách hàng' : 'Quản trị viên')
    );
  }
}

function customerInput(dto: CustomerEditOrderDto): AdminEditOrderDto {
  return { shippingAddress: dto.shippingAddress, note: dto.note };
}

/** Kết quả trả về cho màn hình: tổng cũ/mới, tiền hoàn, có huỷ vận đơn không (nhân viên thấy cả dòng hàng). */
function summary(plan: EditPlan, withItems: boolean) {
  return {
    changes: plan.changes,
    subtotal: plan.subtotal,
    discount: plan.discount,
    shippingFee: plan.shippingFee,
    oldTotal: plan.oldTotal,
    total: plan.total,
    refund: plan.refund,
    cancelWaybill: plan.cancelWaybill,
    ...(withItems ? { items: itemsWithoutCosts(plan.items) } : {}),
  };
}
