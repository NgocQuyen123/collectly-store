import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { orderStatusEmail } from '../orders/order-emails';
import { InvoicesService } from '../invoices/invoices.service';
import { NotificationsService } from '../notifications/notifications.service';
import { OrderReconciliationService } from '../orders/order-reconciliation.service';
import { RefundsService } from '../refunds/refunds.service';
import type { MatchStatus } from './schemas/webhook-log.schema';

export type IncomingTransfer = {
  transactionId: string;
  amount: number;
  referenceCode?: string;
  at: Date;
};

type OrderLike = NonNullable<
  Awaited<ReturnType<OrderReconciliationService['findByCode']>>
>;

const money = (value: number) => `${value.toLocaleString('vi-VN')}đ`;

/**
 * Khớp một giao dịch chuyển khoản với đơn (UC15, UC32):
 * cộng dồn tiền nhận → đủ thì xác nhận thanh toán, thiếu thì chờ chuyển thêm (đối soát tay),
 * thừa thì tự tạo yêu cầu hoàn phần chênh, trả muộn / đơn đã thanh toán thì hoàn toàn bộ.
 */
@Injectable()
export class PaymentMatchingService {
  constructor(
    private readonly orders: OrderReconciliationService,
    private readonly refunds: RefundsService,
    private readonly notifications: NotificationsService,
    private readonly invoices: InvoicesService,
    private readonly config: ConfigService,
  ) {}

  async match(
    order: OrderLike,
    transfer: IncomingTransfer,
  ): Promise<{ matchStatus: MatchStatus; note?: string }> {
    const updated = await this.orders.addReceived(order._id, transfer);
    if (!updated) return this.handleLate(order, transfer);

    const received = updated.receivedAmount ?? 0;
    if (received < updated.totalPrice) {
      const missing = updated.totalPrice - received;
      const note = `Đã nhận ${money(received)}, còn thiếu ${money(missing)}.`;
      await this.orders.flagForManualReview(order._id, `Chuyển thiếu: ${note}`);
      await this.notifyUser(
        order,
        'Thanh toán chưa đủ',
        `Đơn ${order.code}: ${note} Vui lòng chuyển thêm phần còn thiếu với cùng nội dung chuyển khoản.`,
      );
      await this.notifications.notifyStaff({
        type: 'payment',
        title: 'Giao dịch chuyển thiếu',
        body: `${order.code}: ${note}`,
        link: '/admin/transactions',
      });
      return { matchStatus: 'underpaid', note };
    }

    const paid = await this.orders.markPaid(order._id, transfer.at);
    if (!paid)
      return {
        matchStatus: 'matched',
        note: 'Đơn đã được xử lý bởi giao dịch khác.',
      };
    const confirmed = await this.orders.autoConfirm(order._id, transfer.at);
    await this.notifyUser(
      order,
      'Chuyển khoản thành công',
      confirmed
        ? `Đã nhận ${money(order.totalPrice)} cho đơn ${order.code}. Đơn đã được tự động xác nhận và cửa hàng đang chuẩn bị hàng.`
        : `Đã nhận ${money(order.totalPrice)} cho đơn ${order.code}. Đơn đang chờ cửa hàng xác nhận.`,
      true,
    );
    await this.invoices.issueAndSendForOrder(order._id.toString());
    await this.notifications.notifyStaff({
      type: 'payment',
      title: 'Đơn đã thanh toán',
      body: `${order.code} — ${money(order.totalPrice)}`,
      link: '/admin/orders',
    });

    const overpaid = received - updated.totalPrice;
    if (overpaid > 0) {
      await this.refunds.createRequest({
        orderId: order._id,
        orderCode: order.code,
        userId: order.userId,
        amount: overpaid,
        reason: `Chuyển thừa ${money(overpaid)}`,
        source: 'overpaid',
        transactionId: transfer.transactionId,
      });
      return {
        matchStatus: 'overpaid',
        note: `Thừa ${money(overpaid)}, đã tạo yêu cầu hoàn tiền.`,
      };
    }
    return { matchStatus: 'matched' };
  }

  /** Đơn đã thanh toán / đã huỷ / quá hạn: hoàn toàn bộ số tiền của giao dịch này. */
  private async handleLate(
    order: OrderLike,
    transfer: IncomingTransfer,
  ): Promise<{ matchStatus: MatchStatus; note: string }> {
    const alreadyPaid = order.paymentStatus === 'paid';
    const reason = alreadyPaid
      ? `Đơn ${order.code} đã thanh toán trước đó, giao dịch bị trùng`
      : `Thanh toán sau khi đơn ${order.code} hết hạn / đã huỷ`;
    await this.refunds.createRequest({
      orderId: order._id,
      orderCode: order.code,
      userId: order.userId,
      amount: transfer.amount,
      reason,
      source: alreadyPaid ? 'overpaid' : 'late_payment',
      transactionId: transfer.transactionId,
    });
    await this.notifyUser(
      order,
      'Đã nhận tiền nhưng đơn không còn hiệu lực',
      `${reason}. Cửa hàng sẽ hoàn ${money(transfer.amount)} cho bạn.`,
    );
    return {
      matchStatus: alreadyPaid ? 'overpaid' : 'late',
      note: `${reason}; đã tạo yêu cầu hoàn tiền.`,
    };
  }

  private notifyUser(
    order: OrderLike,
    title: string,
    body: string,
    email = false,
  ) {
    const id = order._id.toString();
    const base = (
      this.config.get<string>('FRONTEND_URL') || 'http://localhost:3000'
    )
      .split(',')[0]
      .trim()
      .replace(/\/$/, '');
    return this.notifications
      .notifyUser(
        order.userId,
        {
          type: 'payment',
          title,
          body,
          link: `/tai-khoan/don-hang/${id}`,
        },
        email
          ? (to) =>
              orderStatusEmail(
                to,
                order.code ?? '',
                title,
                body,
                `${base}/tai-khoan/don-hang/${id}`,
              )
          : undefined,
      )
      .catch(() => undefined);
  }
}
