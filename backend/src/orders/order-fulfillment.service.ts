import {
  BadRequestException,
  ConflictException,
  Injectable,
} from '@nestjs/common';
import { InventoryService } from '../inventory/inventory.service';
import { RefundsService } from '../refunds/refunds.service';
import { ShipmentsService } from '../shipping/shipments.service';
import { UsersService } from '../users/users.service';
import {
  AdminCancelOrderDto,
  ChangeStatusDto,
  ShippingStatusDto,
} from './dto/admin-order.dto';
import { OrderCancellationService } from './order-cancellation.service';
import { OrderNotifierService } from './order-notifier.service';
import {
  canTransition,
  forwardSteps,
  ORDER_STATUS_LABELS,
  sourcesOf,
  type OrderStatus,
} from './order-status';
import { OrderTransitionsService } from './order-transitions.service';
import type { OrderDocument } from './schemas/order.schema';

/** Xử lý đơn phía admin (UC27): xác nhận, huỷ, cập nhật giao hàng thủ công, nhận hàng hoàn. */
@Injectable()
export class OrderFulfillmentService {
  constructor(
    private readonly transitions: OrderTransitionsService,
    private readonly cancellation: OrderCancellationService,
    private readonly shipments: ShipmentsService,
    private readonly inventory: InventoryService,
    private readonly refunds: RefundsService,
    private readonly notifier: OrderNotifierService,
    private readonly users: UsersService,
  ) {}

  /** Xác nhận đơn: COD hoặc chuyển khoản đã thanh toán (UC27 bước 3, 3a). */
  async confirm(id: string, actorId: string) {
    const order = await this.transitions.findOrThrow(id);
    if (order.paymentMethod === 'bank' && order.paymentStatus !== 'paid') {
      throw new ConflictException(
        'Đơn chuyển khoản chưa thanh toán, chưa thể xác nhận.',
      );
    }
    const updated = await this.transitions.moveOrThrow(order._id, 'confirmed', {
      by: await this.actorName(actorId),
      set: { confirmedAt: new Date() },
    });
    await this.notifier.notify(
      updated,
      'Đơn hàng đã được xác nhận',
      `Cửa hàng đã xác nhận đơn ${updated.code} và đang chuẩn bị hàng.`,
    );
    return updated.toObject();
  }

  /** Admin tự đổi trạng thái theo vòng đời đơn; mỗi trạng thái đích dùng đúng use case có sẵn. */
  async changeStatus(id: string, dto: ChangeStatusDto, actorId: string) {
    const order = await this.transitions.findOrThrow(id);
    if (order.deliveryMethod === 'pickup') {
      if (['awaiting_pickup', 'shipping', 'returning'].includes(dto.status))
        throw new ConflictException(
          'Đơn nhận tại cửa hàng không giao qua đơn vị vận chuyển.',
        );
      if (
        dto.status === 'delivered' &&
        (order.status === 'pending' || order.status === 'confirmed')
      ) {
        if (order.status === 'pending') await this.confirm(id, actorId);
        return this.handOver(id, dto.note, actorId);
      }
    }
    // Đi tắt tới "Đã giao": lần lượt qua từng bước trung gian (mỗi bước đủ tác dụng phụ như khi bấm riêng).
    const steps = forwardSteps(order.status, dto.status);
    if (steps) return this.advance(id, steps, dto.note, actorId);
    if (!canTransition(order.status, dto.status)) {
      throw new ConflictException(
        `Không thể chuyển đơn từ "${ORDER_STATUS_LABELS[order.status]}" sang "${ORDER_STATUS_LABELS[dto.status]}".`,
      );
    }
    switch (dto.status) {
      case 'confirmed':
        if (order.status !== 'pending')
          throw new ConflictException(
            'Đơn đã có vận đơn: hãy dùng "Huỷ vận đơn" để quay về Đã xác nhận.',
          );
        return this.confirm(id, actorId);
      case 'cancelled':
        if (!dto.note?.trim())
          throw new BadRequestException('Vui lòng nhập lý do huỷ đơn.');
        return this.cancel(id, { reason: dto.note }, actorId);
      case 'shipping':
      case 'delivered':
      case 'returning':
        return this.updateShippingStatus(
          id,
          { status: dto.status, note: dto.note },
          actorId,
        );
      case 'returned':
        return this.markReturnReceived(id, dto.note, actorId);
      default: {
        const updated = await this.transitions.moveOrThrow(
          order._id,
          dto.status,
          { by: await this.actorName(actorId), note: dto.note },
        );
        return updated.toObject();
      }
    }
  }

  /** Đi lần lượt qua các bước; lỗi giữa chừng thì dừng, các bước đã xong được giữ nguyên. */
  private async advance(
    id: string,
    steps: OrderStatus[],
    note: string | undefined,
    actorId: string,
  ) {
    let result: unknown;
    for (const [index, step] of steps.entries()) {
      const stepNote = index === steps.length - 1 ? note : undefined;
      if (step === 'confirmed') {
        result = await this.confirm(id, actorId);
      } else if (step === 'awaiting_pickup') {
        const moved = await this.transitions.moveOrThrow(id, step, {
          by: await this.actorName(actorId),
          note: stepNote,
        });
        result = moved.toObject();
      } else {
        result = await this.updateShippingStatus(
          id,
          { status: step as 'shipping' | 'delivered', note: stepNote },
          actorId,
        );
      }
    }
    return result;
  }

  /** Admin huỷ đơn (UC27 4a): bắt buộc lý do; đơn đã có vận đơn thì huỷ vận đơn trước. */
  async cancel(id: string, dto: AdminCancelOrderDto, actorId: string) {
    const order = await this.transitions.findOrThrow(id);
    if (
      order.status === 'awaiting_pickup' &&
      order.shipment?.trackingCode &&
      !order.shipment.exportStatus
    ) {
      await this.shipments.cancel(order.shipment.trackingCode, dto.reason);
    }
    return this.cancellation.cancel(
      { _id: order._id },
      {
        by: 'admin',
        actorName: await this.actorName(actorId),
        reason: dto.reason.trim(),
        allowedFrom: sourcesOf('cancelled'),
      },
    );
  }

  /** Cập nhật tay trạng thái giao hàng khi ViettelPost không gửi webhook (UC28 ngoại lệ). */
  async updateShippingStatus(
    id: string,
    dto: ShippingStatusDto,
    actorId: string,
  ) {
    const by = await this.actorName(actorId);
    const now = new Date();
    const set: Record<string, unknown> = {};
    if (dto.status === 'delivered') {
      set.deliveredAt = now;
      set['shipment.codCollected'] = true;
    }
    const order = await this.transitions.findOrThrow(id);
    if (order.deliveryMethod === 'pickup') {
      if (dto.status !== 'delivered')
        throw new ConflictException(
          'Đơn nhận tại cửa hàng không giao qua đơn vị vận chuyển.',
        );
      if (order.status === 'confirmed')
        return this.handOver(id, dto.note, actorId);
    }
    if (
      dto.status === 'delivered' &&
      order.paymentMethod === 'cod' &&
      order.paymentStatus !== 'paid'
    ) {
      set.paymentStatus = 'paid';
      set.paidAt = now;
      set.receivedAmount = order.totalPrice;
    }
    const updated = await this.transitions.moveOrThrow(order._id, dto.status, {
      by,
      note: dto.note,
      set,
    });
    await this.notifyShippingStage(updated, dto.status);
    return updated.toObject();
  }

  /** Đơn nhận tại cửa hàng: khách lấy hàng tại quầy → "Đã giao" ngay từ "Đã xác nhận" (không có vận đơn). */
  private async handOver(
    id: string,
    note: string | undefined,
    actorId: string,
  ) {
    const order = await this.transitions.findOrThrow(id);
    const now = new Date();
    const set: Record<string, unknown> = { deliveredAt: now };
    if (order.paymentMethod === 'cod' && order.paymentStatus !== 'paid') {
      set.paymentStatus = 'paid';
      set.paidAt = now;
      set.receivedAmount = order.totalPrice;
    }
    const updated = await this.transitions.moveOrThrow(order._id, 'delivered', {
      by: await this.actorName(actorId),
      note: note?.trim() || 'Khách đã nhận hàng tại cửa hàng',
      set,
      from: ['confirmed'],
      where: { deliveryMethod: 'pickup' },
    });
    await this.notifyShippingStage(updated, 'delivered');
    return updated.toObject();
  }

  /** Kho đã nhận lại hàng hoàn (giao thất bại): cộng lại tồn kho, hoàn tiền nếu đã thanh toán. */
  async markReturnReceived(
    id: string,
    note: string | undefined,
    actorId: string,
  ) {
    const updated = await this.transitions.moveOrThrow(id, 'returned', {
      by: await this.actorName(actorId),
      note,
    });
    if (!updated.code) throw new BadRequestException('Đơn không hợp lệ.');
    if (updated.stockReserved !== false) {
      await this.inventory.releaseForOrder(
        updated.items.map((item) => ({
          productId: item.productId.toString(),
          sku: item.sku,
          quantity: item.quantity,
          name: item.name,
        })),
        updated.code,
        'return',
        'Nhận lại hàng hoàn (giao thất bại)',
      );
    }
    if (updated.paymentMethod === 'bank' && updated.paymentStatus === 'paid') {
      await this.refunds.createRequest({
        orderId: updated._id,
        orderCode: updated.code,
        userId: updated.userId,
        amount: updated.receivedAmount || updated.totalPrice,
        reason: 'Giao hàng thất bại, hàng đã hoàn về kho',
        source: 'return',
      });
    }
    return updated.toObject();
  }

  async notifyShippingStage(
    order: OrderDocument,
    stage:
      'awaiting_pickup' | 'shipping' | 'delivered' | 'returning' | 'confirmed',
  ) {
    const messages = {
      awaiting_pickup: [
        'Đơn hàng đã được đóng gói',
        order.shipment?.trackingCode
          ? `Đơn ${order.code} đã có mã vận đơn ${order.shipment.trackingCode} và đang chờ bưu tá ViettelPost lấy hàng.`
          : `Đơn ${order.code} đã được đóng gói và đang chờ bàn giao cho ViettelPost.`,
      ],
      shipping: [
        'Đơn hàng đang được giao',
        `Đơn ${order.code} đã được bàn giao cho ViettelPost và đang trên đường tới bạn.`,
      ],
      delivered: [
        'Giao hàng thành công',
        `Đơn ${order.code} đã giao thành công. Hãy đánh giá sản phẩm để nhận ưu đãi lần sau!`,
      ],
      returning: [
        'Giao hàng không thành công',
        `Đơn ${order.code} giao không thành công và đang được hoàn về cửa hàng.`,
      ],
      confirmed: [
        'Vận đơn đã huỷ',
        `Vận đơn của đơn ${order.code} đã bị huỷ, cửa hàng sẽ tạo lại vận đơn.`,
      ],
    } as const;
    const [title, body] = messages[stage];
    await this.notifier
      .notify(order, title, body, {
        type: 'shipping',
        email: stage === 'delivered' || stage === 'returning',
      })
      .catch(() => undefined);
  }

  private async actorName(actorId: string) {
    const [actor] = await this.users.findContacts([actorId]);
    return actor?.name ?? 'Quản trị viên';
  }
}
