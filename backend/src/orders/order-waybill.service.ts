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

  async create(id: string, dto: CreateWaybillDto, actorId: string) {
    const order = await this.transitions.findOrThrow(id);
    if (order.deliveryMethod === 'pickup')
      throw new ConflictException(
        'Đơn khách nhận tại cửa hàng, không cần tạo vận đơn.',
      );
    if (order.status !== 'confirmed')
      throw new ConflictException('Chỉ tạo vận đơn cho đơn đã xác nhận.');
    if (order.shipment?.trackingCode)
      throw new ConflictException('Đơn đã có vận đơn.');
    const address = order.shippingAddress;
    if (!address.provinceId || !address.districtId || !address.wardId) {
      throw new BadRequestException(
        'Địa chỉ nhận thiếu tỉnh/quận/phường, vui lòng kiểm tra lại đơn hàng.',
      );
    }
    const defaults = await this.shipments.draftDefaults();
    const parcel = await this.parcelOf(order, defaults.defaultWeight);
    const weight = dto.weight ?? parcel.weight;
    const serviceCode =
      dto.serviceCode ||
      order.shipping?.serviceCode ||
      defaults.defaultServiceCode;
    const created = await this.shipments.create({
      orderCode: order.code ?? order._id.toString(),
      receiver: {
        name: address.receiver,
        phone: address.phone,
        address: [address.detail, address.wardName, address.provinceName]
          .filter(Boolean)
          .join(', '),
        provinceId: address.provinceId,
        districtId: address.districtId,
        wardId: address.wardId,
      },
      items: order.items.map((item, index) => ({
        name: item.name,
        price: item.price,
        quantity: item.quantity,
        weight: parcel.lines[index].weight,
      })),
      weight,
      length: dto.length ?? parcel.length,
      width: dto.width ?? parcel.width,
      height: dto.height ?? parcel.height,
      serviceCode,
      codAmount: this.codAmountOf(order),
      productValue: order.subtotal ?? order.totalPrice,
      payer: dto.payer,
      note: dto.note,
    });
    const now = new Date();
    const actor = await this.actorName(actorId);
    const updated = await this.transitions.move(order._id, 'awaiting_pickup', {
      by: actor,
      note: `Tạo vận đơn ${created.trackingCode}`,
      from: ['confirmed'],
      set: {
        'shipment.trackingCode': created.trackingCode,
        'shipment.fee': created.fee,
        'shipment.serviceCode': serviceCode,
        'shipment.weight': weight,
        'shipment.expectedHours': created.expectedHours,
        'shipment.createdAt': now,
        'shipment.statusName': 'Chờ lấy hàng',
      },
    });
    if (!updated) {
      // Đơn vừa bị huỷ/đổi trong lúc gọi ViettelPost → huỷ vận đơn vừa tạo để không lệch.
      await this.shipments
        .cancel(created.trackingCode, 'Đơn hàng đã thay đổi trạng thái')
        .catch(() => undefined);
      throw new ConflictException(
        'Đơn hàng đã thay đổi trạng thái trong lúc tạo vận đơn.',
      );
    }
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

  /** Huỷ vận đơn trước khi bưu tá lấy hàng (UC28 1a) → đơn quay lại "Đã xác nhận". */
  async cancel(id: string, note: string | undefined, actorId: string) {
    const order = await this.transitions.findOrThrow(id);
    const trackingCode = order.shipment?.trackingCode;
    if (order.status !== 'awaiting_pickup' || !trackingCode) {
      throw new ConflictException(
        'Chỉ huỷ được vận đơn khi đơn đang chờ lấy hàng.',
      );
    }
    await this.shipments.cancel(trackingCode, note || 'Cửa hàng huỷ vận đơn');
    const updated = await this.transitions.moveOrThrow(order._id, 'confirmed', {
      by: await this.actorName(actorId),
      note: `Huỷ vận đơn ${trackingCode}${note ? `: ${note}` : ''}`,
      from: ['awaiting_pickup'],
      set: {
        shipment: {
          events: [],
          cancelledTrackingCodes: [
            ...(order.shipment?.cancelledTrackingCodes ?? []),
            trackingCode,
          ],
        },
      },
    });
    return updated.toObject();
  }

  async print(ids: string[]) {
    const codes: string[] = [];
    for (const id of ids) {
      const order = await this.transitions.findOrThrow(id);
      if (order.shipment?.trackingCode) codes.push(order.shipment.trackingCode);
    }
    if (!codes.length)
      throw new BadRequestException('Các đơn đã chọn chưa có vận đơn.');
    return this.shipments.printLabel(codes);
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
