import {
  BadRequestException,
  ConflictException,
  Injectable,
} from '@nestjs/common';
import { ProductsService } from '../products/products.service';
import { ShipmentsService } from '../shipping/shipments.service';
import { UsersService } from '../users/users.service';
import { CreateWaybillDto } from './dto/admin-order.dto';
import { OrderFulfillmentService } from './order-fulfillment.service';
import { buildParcel } from './order-parcel';
import { OrderTransitionsService } from './order-transitions.service';
import type { OrderDocument } from './schemas/order.schema';

/** Vận đơn ViettelPost cho đơn đã xác nhận (UC28): xem trước, tạo, tạo hàng loạt, huỷ, in nhãn. */
@Injectable()
export class OrderWaybillService {
  constructor(
    private readonly transitions: OrderTransitionsService,
    private readonly shipments: ShipmentsService,
    private readonly fulfillment: OrderFulfillmentService,
    private readonly users: UsersService,
    private readonly products: ProductsService,
  ) {}

  /** Thông tin điền sẵn: người nhận, khối lượng, kích thước, COD, dịch vụ mặc định. */
  async draft(id: string) {
    const order = await this.transitions.findOrThrow(id);
    const defaults = await this.shipments.draftDefaults();
    const parcel = await this.parcelOf(order, defaults.defaultWeight);
    return {
      orderId: order._id,
      code: order.code,
      status: order.status,
      receiver: order.shippingAddress,
      items: order.items.map((item, index) => ({
        sku: item.sku,
        name: item.name,
        quantity: item.quantity,
        ...parcel.lines[index],
      })),
      weight: parcel.weight,
      length: parcel.length,
      width: parcel.width,
      height: parcel.height,
      missingInfo: parcel.missing,
      codAmount: this.codAmountOf(order),
      productValue: order.subtotal ?? order.totalPrice,
      serviceCode: order.shipping?.serviceCode || defaults.defaultServiceCode,
      payer: defaults.payer,
      sender: defaults.sender,
    };
  }

  /**
   * "Tạo vận đơn": không gọi ViettelPost mà đưa đơn vào hàng đợi file Excel (xem `OrderWaybillExportService`);
   * mã vận đơn do ViettelPost cấp sau khi import, nhân viên nhập lại bằng `assignTrackingCode`.
   */
  async create(id: string, dto: CreateWaybillDto, actorId: string) {
    const order = await this.transitions.findOrThrow(id);
    if (order.deliveryMethod === 'pickup')
      throw new ConflictException(
        'Đơn khách nhận tại cửa hàng, không cần tạo vận đơn.',
      );
    if (order.status !== 'confirmed')
      throw new ConflictException('Chỉ tạo vận đơn cho đơn đã xác nhận.');
    if (order.shipment?.trackingCode || order.shipment?.exportStatus)
      throw new ConflictException('Đơn đã có vận đơn.');
    const address = order.shippingAddress;
    if (!address.provinceId || !address.wardId) {
      throw new BadRequestException(
        'Địa chỉ nhận thiếu tỉnh/thành hoặc phường/xã, vui lòng kiểm tra lại đơn hàng.',
      );
    }
    const defaults = await this.shipments.draftDefaults();
    const parcel = await this.parcelOf(order, defaults.defaultWeight);
    const now = new Date();
    const updated = await this.transitions.move(order._id, 'awaiting_pickup', {
      by: await this.actorName(actorId),
      note: 'Thêm vào file Excel vận đơn ViettelPost (chờ import)',
      from: ['confirmed'],
      set: {
        'shipment.exportStatus': 'pending',
        'shipment.exportQueuedAt': now,
        'shipment.createdAt': now,
        'shipment.statusName': 'Chờ cấp mã vận đơn',
        'shipment.serviceCode':
          dto.serviceCode ||
          order.shipping?.serviceCode ||
          defaults.defaultServiceCode,
        'shipment.weight': dto.weight ?? parcel.weight,
        'shipment.length': dto.length ?? parcel.length,
        'shipment.width': dto.width ?? parcel.width,
        'shipment.height': dto.height ?? parcel.height,
        'shipment.payer': dto.payer ?? defaults.payer,
        'shipment.note': dto.note?.trim() || undefined,
      },
    });
    if (!updated)
      throw new ConflictException(
        'Đơn hàng đã thay đổi trạng thái trong lúc tạo vận đơn.',
      );
    await this.fulfillment
      .notifyShippingStage(updated, 'awaiting_pickup')
      .catch(() => undefined);
    return updated.toObject();
  }

  /** Nhân viên dán mã vận đơn ViettelPost cấp sau khi import file → đơn theo dõi được hành trình, in được nhãn. */
  async assignTrackingCode(id: string, trackingCode: string, actorId: string) {
    const code = trackingCode.trim();
    const order = await this.transitions.findOrThrow(id);
    if (order.status !== 'awaiting_pickup' || !order.shipment?.exportStatus)
      throw new ConflictException(
        'Chỉ nhập mã cho đơn đang chờ lấy hàng được tạo qua file Excel.',
      );
    if (order.shipment.trackingCode)
      throw new ConflictException('Đơn đã có mã vận đơn.');
    const used = await this.transitions.findByTrackingCode(code);
    if (used)
      throw new ConflictException(
        `Mã vận đơn ${code} đã gắn với đơn ${used.code ?? ''}.`,
      );
    const updated = await this.transitions.move(order._id, 'awaiting_pickup', {
      by: await this.actorName(actorId),
      note: `Gán mã vận đơn ${code}`,
      from: ['awaiting_pickup'],
      where: { 'shipment.trackingCode': { $in: [null, ''] } },
      set: {
        'shipment.trackingCode': code,
        'shipment.statusName': 'Chờ lấy hàng',
        'shipment.exportStatus': 'exported',
        'shipment.exportedAt': order.shipment.exportedAt ?? new Date(),
      },
    });
    if (!updated)
      throw new ConflictException('Đơn hàng vừa thay đổi, vui lòng tải lại.');
    await this.fulfillment
      .notifyShippingStage(updated, 'awaiting_pickup')
      .catch(() => undefined);
    return updated.toObject();
  }

  /** Tạo vận đơn hàng loạt (UC28 3a): đơn lỗi không chặn đơn khác. */
  async createMany(ids: string[], actorId: string) {
    const results: {
      id: string;
      ok: boolean;
      trackingCode?: string;
      error?: string;
    }[] = [];
    for (const id of ids) {
      try {
        const order = await this.create(id, {}, actorId);
        results.push({
          id,
          ok: true,
          trackingCode: order.shipment?.trackingCode,
        });
      } catch (error) {
        results.push({
          id,
          ok: false,
          error: error instanceof Error ? error.message : 'Lỗi không xác định',
        });
      }
    }
    return { results, created: results.filter((item) => item.ok).length };
  }

  /**
   * Huỷ vận đơn trước khi bưu tá lấy hàng (UC28 1a) → đơn quay lại "Đã xác nhận".
   * Vận đơn tạo qua file Excel không gọi API ViettelPost: nếu đã import thì phải huỷ thêm trên ViettelPost.
   */
  async cancel(id: string, note: string | undefined, actorId: string) {
    const order = await this.transitions.findOrThrow(id);
    const trackingCode = order.shipment?.trackingCode;
    const viaExcel = Boolean(order.shipment?.exportStatus);
    if (order.status !== 'awaiting_pickup' || !(trackingCode || viaExcel)) {
      throw new ConflictException(
        'Chỉ huỷ được vận đơn khi đơn đang chờ lấy hàng.',
      );
    }
    if (trackingCode && !viaExcel)
      await this.shipments.cancel(trackingCode, note || 'Cửa hàng huỷ vận đơn');
    const label = trackingCode ? ` ${trackingCode}` : '';
    const imported =
      viaExcel && order.shipment?.exportStatus === 'exported'
        ? ' (file đã import, nhớ huỷ trên ViettelPost)'
        : '';
    const updated = await this.transitions.moveOrThrow(order._id, 'confirmed', {
      by: await this.actorName(actorId),
      note: `Huỷ vận đơn${label}${note ? `: ${note}` : ''}${imported}`,
      from: ['awaiting_pickup'],
      set: {
        shipment: {
          events: [],
          cancelledTrackingCodes: [
            ...(order.shipment?.cancelledTrackingCodes ?? []),
            ...(trackingCode ? [trackingCode] : []),
          ],
        },
      },
    });
    return updated.toObject();
  }

  private async parcelOf(order: OrderDocument, defaultWeight: number) {
    const products = await this.products.findByIds(
      order.items.map((item) => item.productId.toString()),
    );
    return buildParcel(order.items, products, defaultWeight);
  }

  /** Tiền thu hộ: tổng đơn nếu COD, 0 nếu đã chuyển khoản. */
  private codAmountOf(order: OrderDocument) {
    return order.paymentMethod === 'cod' ? order.totalPrice : 0;
  }

  private async actorName(actorId: string) {
    const [actor] = await this.users.findContacts([actorId]);
    return actor?.name ?? 'Quản trị viên';
  }
}
