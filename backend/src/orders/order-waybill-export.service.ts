import {
  ConflictException,
  Injectable,
  NotFoundException,
  StreamableFile,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { toXlsx, XLSX_TYPE } from '../common/export/xlsx';
import { UsersService } from '../users/users.service';
import { Order, OrderDocument } from './schemas/order.schema';
import { WAYBILL_SHEET_HEADERS, waybillSheetRow } from './waybill-sheet';

const PENDING = {
  status: 'awaiting_pickup',
  'shipment.exportStatus': 'pending',
} as const;

/**
 * Hàng đợi vận đơn chờ xuất Excel: đơn bấm "Tạo vận đơn" vào đây, nhân viên tải file import lên ViettelPost,
 * rồi bấm "Đã import" để đơn rời hàng đợi (tránh import hai lần → trùng đơn).
 */
@Injectable()
export class OrderWaybillExportService {
  constructor(
    @InjectModel(Order.name) private readonly orders: Model<OrderDocument>,
    private readonly users: UsersService,
  ) {}

  async pending() {
    const rows = await this.orders
      .find(PENDING)
      .sort({ 'shipment.exportQueuedAt': 1, _id: 1 })
      .select(
        'code shippingAddress items totalPrice codAmount paymentMethod shipment',
      )
      .lean();
    return rows.map((order) => ({
      _id: order._id,
      code: order.code,
      receiver: order.shippingAddress.receiver,
      phone: order.shippingAddress.phone,
      address: [
        order.shippingAddress.detail,
        order.shippingAddress.wardName,
        order.shippingAddress.provinceName,
      ]
        .filter(Boolean)
        .join(', '),
      itemCount: order.items.reduce((sum, item) => sum + item.quantity, 0),
      weight: order.shipment?.weight ?? 0,
      codAmount:
        order.codAmount ??
        (order.paymentMethod === 'cod' ? order.totalPrice : 0),
      serviceCode: order.shipment?.serviceCode,
      queuedAt: order.shipment?.exportQueuedAt,
    }));
  }

  /** File .xlsx gồm các đơn đang chờ xuất (hoặc đúng các đơn trong `ids`). */
  async exportFile(ids?: string[]) {
    const filter: Record<string, unknown> = { ...PENDING };
    if (ids?.length)
      filter._id = { $in: ids.map((id) => new Types.ObjectId(id)) };
    const rows = await this.orders
      .find(filter)
      .sort({ 'shipment.exportQueuedAt': 1, _id: 1 })
      .lean();
    if (!rows.length)
      throw new NotFoundException('Chưa có vận đơn nào chờ xuất file.');
    const workbook = toXlsx(
      [...WAYBILL_SHEET_HEADERS],
      rows.map((order, index) => waybillSheetRow(order, index)),
      'Van don',
    );
    const stamp = new Date().toISOString().slice(0, 16).replace(/[-:T]/g, '');
    return new StreamableFile(workbook, {
      type: XLSX_TYPE,
      disposition: `attachment; filename="van-don-viettelpost-${stamp}.xlsx"`,
    });
  }

  /** Sau khi đã import file lên ViettelPost: các đơn rời hàng đợi. Chỉ đổi đơn còn đang chờ xuất. */
  async markExported(ids: string[], actorId: string) {
    const [actor] = await this.users.findContacts([actorId]);
    const now = new Date();
    const result = await this.orders
      .updateMany(
        { ...PENDING, _id: { $in: ids.map((id) => new Types.ObjectId(id)) } },
        {
          $set: {
            'shipment.exportStatus': 'exported',
            'shipment.exportedAt': now,
          },
          $push: {
            statusHistory: {
              status: 'awaiting_pickup',
              at: now,
              by: actor?.name ?? 'Quản trị viên',
              note: 'Đã import file vận đơn lên ViettelPost',
            },
          },
        },
      )
      .exec();
    if (!result.modifiedCount)
      throw new ConflictException(
        'Các đơn đã chọn không còn ở hàng đợi xuất file.',
      );
    return { updated: result.modifiedCount };
  }
}
