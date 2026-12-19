import { BadRequestException, Injectable } from '@nestjs/common';
import { RefundsService } from '../refunds/refunds.service';
import { UsersService } from '../users/users.service';
import { CreateOrderRefundDto } from './dto/order-refund.dto';
import { paidAmount, refundableAmount } from './order-money';
import { OrderTransitionsService } from './order-transitions.service';

const money = (value: number) => `${value.toLocaleString('vi-VN')}đ`;

/** Hoàn tiền tay / hoàn một phần cho một đơn: không bao giờ hoàn vượt số tiền khách đã trả. */
@Injectable()
export class OrderRefundsService {
  constructor(
    private readonly transitions: OrderTransitionsService,
    private readonly refunds: RefundsService,
    private readonly users: UsersService,
  ) {}

  /** Số đã trả, đã hoàn (kể cả yêu cầu chưa chuyển), còn hoàn được + danh sách khoản hoàn của đơn. */
  async summary(orderId: string) {
    const order = await this.transitions.findOrThrow(orderId);
    const [refunded, items] = await Promise.all([
      this.refunds.totalForOrder(order._id),
      this.refunds.listForOrder(order._id),
    ]);
    const paid = paidAmount(order);
    return {
      paid,
      refunded,
      refundable: refundableAmount(paid, refunded),
      items,
    };
  }

  async create(orderId: string, dto: CreateOrderRefundDto, actorId: string) {
    const order = await this.transitions.findOrThrow(orderId);
    const paid = paidAmount(order);
    if (paid <= 0)
      throw new BadRequestException(
        'Đơn chưa thu tiền của khách nên chưa thể hoàn tiền.',
      );
    const refundable = refundableAmount(
      paid,
      await this.refunds.totalForOrder(order._id),
    );
    if (dto.amount > refundable)
      throw new BadRequestException(
        `Số tiền hoàn vượt số còn được hoàn (${money(refundable)}).`,
      );
    const [actor] = await this.users.findContacts([actorId]);
    return this.refunds.createRequest({
      orderId: order._id,
      orderCode: order.code,
      userId: order.userId,
      amount: dto.amount,
      reason: dto.reason.trim(),
      source: 'manual',
      bankAccount: dto.bankAccount,
      createdBy: actor?.name ?? 'Quản trị viên',
    });
  }
}
