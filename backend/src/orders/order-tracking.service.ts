import { Injectable, Logger, UnauthorizedException } from '@nestjs/common';
import { timingSafeEqual } from 'node:crypto';
import { ShipmentsService } from '../shipping/shipments.service';
import { shipmentStageOf } from '../shipping/viettelpost-waybill';
import { OrderFulfillmentService } from './order-fulfillment.service';
import type { OrderStatus } from './order-status';
import { OrderTransitionsService } from './order-transitions.service';
import {
  toTrackingEvent,
  type ViettelPostWebhookPayload,
} from './viettelpost-webhook-payload';

const safeEqual = (a: string, b: string) => {
  const left = Buffer.from(a);
  const right = Buffer.from(b);
  return left.length === right.length && timingSafeEqual(left, right);
};

/**
 * Webhook hành trình ViettelPost (UC29): xác thực token, chống xử lý trùng,
 * lưu sự kiện và đồng bộ trạng thái đơn (đang giao / đã giao / hoàn hàng / huỷ vận đơn).
 */
@Injectable()
export class OrderTrackingService {
  private readonly logger = new Logger(OrderTrackingService.name);

  constructor(
    private readonly transitions: OrderTransitionsService,
    private readonly shipments: ShipmentsService,
    private readonly fulfillment: OrderFulfillmentService,
  ) {}

  async handleWebhook(payload: ViettelPostWebhookPayload) {
    const expected = this.shipments.webhookToken;
    if (
      !expected ||
      typeof payload?.TOKEN !== 'string' ||
      !safeEqual(payload.TOKEN, expected)
    ) {
      this.logger.warn('Rejected ViettelPost webhook: invalid token.');
      throw new UnauthorizedException('Invalid webhook token.');
    }
    const now = new Date();
    const event = toTrackingEvent(payload, now);
    if (!event) return { status: 200, message: 'ignored' };

    const order =
      (await this.transitions.findByTrackingCode(event.trackingCode)) ??
      (event.orderReference
        ? await this.transitions.findByCode(event.orderReference)
        : null);
    if (!order || order.shipment?.trackingCode !== event.trackingCode) {
      this.logger.warn(
        `ViettelPost webhook for unknown waybill ${event.trackingCode}.`,
      );
      return { status: 200, message: 'unknown waybill' };
    }

    // Chống trùng: chỉ thêm sự kiện chưa có (cùng mã trạng thái + thời điểm).
    const stored = await this.transitions.updateShipment(
      order._id,
      {
        $push: {
          'shipment.events': {
            statusCode: event.statusCode,
            statusName: event.statusName,
            note: event.note,
            at: event.at,
            source: 'viettelpost',
          },
        },
        $set: {
          'shipment.statusCode': event.statusCode,
          'shipment.statusName': event.statusName,
        },
      },
      {
        'shipment.events': {
          $not: { $elemMatch: { statusCode: event.statusCode, at: event.at } },
        },
      },
    );
    if (!stored) return { status: 200, message: 'duplicate' };

    await this.applyStage(
      order._id.toString(),
      shipmentStageOf(event.statusCode),
      event.statusName,
      now,
    );
    return { status: 200, message: 'ok' };
  }

  private async applyStage(
    orderId: string,
    stage: ReturnType<typeof shipmentStageOf>,
    statusName: string | undefined,
    now: Date,
  ) {
    const by = 'ViettelPost';
    let target: OrderStatus | null = null;
    let from: OrderStatus[] = [];
    let set: Record<string, unknown> = {};
    switch (stage) {
      case 'picked_up':
      case 'in_transit':
        target = 'shipping';
        from = ['awaiting_pickup'];
        break;
      case 'delivered':
        target = 'delivered';
        from = ['awaiting_pickup', 'shipping'];
        set = { deliveredAt: now, 'shipment.codCollected': true };
        break;
      case 'returning':
        target = 'returning';
        from = ['awaiting_pickup', 'shipping'];
        break;
      case 'cancelled':
        target = 'confirmed';
        from = ['awaiting_pickup'];
        break;
      default:
        return;
    }
    let updated = await this.transitions.move(orderId, target, {
      by,
      note: statusName,
      from,
      set,
    });
    if (!updated) return;
    if (
      target === 'delivered' &&
      updated.paymentMethod === 'cod' &&
      updated.paymentStatus !== 'paid'
    ) {
      updated =
        (await this.transitions.updateShipment(updated._id, {
          $set: {
            paymentStatus: 'paid',
            paidAt: now,
            receivedAmount: updated.totalPrice,
          },
        })) ?? updated;
    }
    await this.fulfillment.notifyShippingStage(updated, target);
  }
}
