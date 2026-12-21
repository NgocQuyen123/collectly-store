import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { isValidObjectId, Model } from 'mongoose';
import { RefundsService } from '../refunds/refunds.service';
import { Order, OrderDocument } from './schemas/order.schema';

/**
 * Xoá hẳn đơn hàng khỏi database. Chỉ cho đơn đã huỷ / hết hạn mà chưa từng thu tiền:
 * đơn đã thu tiền hoặc đã giao còn dính hóa đơn, hoàn tiền, đổi trả, báo cáo doanh thu nên phải giữ lại.
 * Tồn kho và lượt mã giảm giá đã được hoàn lúc huỷ đơn nên không cần xử lý thêm ở đây.
 */
@Injectable()
export class OrderDeletionService {
  constructor(
    @InjectModel(Order.name) private readonly orders: Model<OrderDocument>,
    private readonly refunds: RefundsService,
  ) {}

  async remove(id: string) {
    if (!isValidObjectId(id))
      throw new NotFoundException('Không tìm thấy đơn hàng.');
    const order = await this.orders
      .findById(id)
      .select('code status paymentStatus receivedAmount')
      .lean();
    if (!order) throw new NotFoundException('Không tìm thấy đơn hàng.');
    if (order.status !== 'cancelled')
      throw new ConflictException(
        'Chỉ xoá được đơn đã huỷ hoặc đã hết hạn thanh toán. Hãy huỷ đơn trước.',
      );
    if (order.paymentStatus === 'paid' || (order.receivedAmount ?? 0) > 0)
      throw new ConflictException(
        'Đơn đã nhận tiền của khách nên không thể xoá (cần giữ cho đối soát và hoàn tiền).',
      );
    if ((await this.refunds.totalForOrder(order._id)) > 0)
      throw new ConflictException(
        'Đơn đã có khoản hoàn tiền nên không thể xoá.',
      );

    // Điều kiện nằm trong lệnh xoá để đơn không bị xoá nhầm nếu vừa đổi trạng thái / vừa nhận tiền.
    const result = await this.orders
      .deleteOne({
        _id: order._id,
        status: 'cancelled',
        paymentStatus: { $ne: 'paid' },
        receivedAmount: { $not: { $gt: 0 } },
      })
      .exec();
    if (result.deletedCount !== 1)
      throw new ConflictException(
        'Đơn hàng vừa thay đổi, không thể xoá. Vui lòng tải lại.',
      );
    return { id, code: order.code ?? null };
  }
}
