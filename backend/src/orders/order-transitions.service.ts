import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { isValidObjectId, Model, Types } from 'mongoose';
import {
  ORDER_STATUS_LABELS,
  sourcesOf,
  type OrderStatus,
} from './order-status';
import { Order, OrderDocument } from './schemas/order.schema';

export type TransitionOptions = {
  by: string;
  note?: string;
  set?: Record<string, unknown>;
  /** Điều kiện thêm (vd: đơn chuyển khoản phải đã thanh toán). */
  where?: Record<string, unknown>;
  from?: OrderStatus[];
};

/** Đổi trạng thái đơn nguyên tử theo bảng chuyển trạng thái, ghi lịch sử. */
@Injectable()
export class OrderTransitionsService {
  constructor(
    @InjectModel(Order.name) private readonly orders: Model<OrderDocument>,
  ) {}

  async findOrThrow(id: string | Types.ObjectId) {
    if (!isValidObjectId(id))
      throw new NotFoundException('Không tìm thấy đơn hàng.');
    const order = await this.orders.findById(id).exec();
    if (!order) throw new NotFoundException('Không tìm thấy đơn hàng.');
    return order;
  }

  findByTrackingCode(trackingCode: string) {
    return this.orders
      .findOne({ 'shipment.trackingCode': trackingCode })
      .exec();
  }

  findByCode(code: string) {
    return this.orders.findOne({ code }).exec();
  }

  /** Trả đơn sau khi đổi, hoặc null nếu đơn không còn ở trạng thái nguồn hợp lệ. */
  move(
    id: Types.ObjectId | string,
    to: OrderStatus,
    options: TransitionOptions,
  ) {
    const now = new Date();
    return this.orders
      .findOneAndUpdate(
        {
          _id: id,
          status: { $in: options.from ?? sourcesOf(to) },
          ...(options.where ?? {}),
        },
        {
          $set: { status: to, ...(options.set ?? {}) },
          $push: {
            statusHistory: {
              status: to,
              at: now,
              by: options.by,
              note: options.note,
            },
          },
        },
        { new: true },
      )
      .exec();
  }

  async moveOrThrow(
    id: Types.ObjectId | string,
    to: OrderStatus,
    options: TransitionOptions,
  ) {
    const updated = await this.move(id, to, options);
    if (updated) return updated;
    const current = await this.findOrThrow(id);
    throw new ConflictException(
      `Không thể chuyển đơn từ "${ORDER_STATUS_LABELS[current.status]}" sang "${ORDER_STATUS_LABELS[to]}".`,
    );
  }

  /** Cập nhật dữ liệu đơn không đổi trạng thái (vận đơn, thanh toán COD). */
  updateShipment(
    id: Types.ObjectId | string,
    update: Record<string, unknown>,
    where: Record<string, unknown> = {},
  ) {
    return this.orders
      .findOneAndUpdate({ _id: id, ...where }, update, { new: true })
      .exec();
  }
}
