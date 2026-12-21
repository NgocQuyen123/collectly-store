import { BadRequestException, Injectable } from '@nestjs/common';
import type { Types } from 'mongoose';
import { OrderLookupService } from '../orders/order-lookup.service';
import { paidAmount } from '../orders/order-money';
import { RefundsService } from '../refunds/refunds.service';
import type { ReturnRequest } from './schemas/return-request.schema';

/** Dùng giá chụp trong đơn, phân bổ giảm giá theo giá trị hàng trả và giữ nguyên phí giao hàng. */
export function prorateReturnAmount(
  itemsValue: number,
  subtotal: number,
  discount: number,
) {
  if (
    ![itemsValue, subtotal, discount].every(Number.isSafeInteger) ||
    subtotal <= 0 ||
    itemsValue <= 0
  )
    return 0;
  const netSubtotal = Math.max(0, subtotal - discount);
  return Number(
    (BigInt(Math.min(itemsValue, subtotal)) * BigInt(netSubtotal)) /
      BigInt(subtotal),
  );
}

@Injectable()
export class ReturnRefundService {
  constructor(
    private readonly orders: OrderLookupService,
    private readonly refunds: RefundsService,
  ) {}

  async prepare(request: ReturnRequest & { _id: Types.ObjectId }) {
    const account = request.refundAccount;
    if (!account?.accountNumber || !account.bankName || !account.accountName) {
      throw new BadRequestException(
        'Yêu cầu thiếu thông tin tài khoản nhận tiền.',
      );
    }
    const order = await this.orders.findById(request.orderId.toString());
    const reserved = await this.refunds.totalForOrder(request.orderId);
    const amount = Math.min(
      request.refundAmount ?? 0,
      order ? paidAmount(order) - reserved : 0,
    );
    if (amount <= 0)
      throw new BadRequestException('Đơn hàng không còn số tiền có thể hoàn.');
    return {
      orderId: request.orderId,
      orderCode: request.orderCode,
      userId: request.userId,
      returnRequestId: request._id,
      amount,
      reason: `Trả hàng: ${request.reason}`,
      source: 'return' as const,
      bankAccount: {
        bankName: account.bankName,
        accountNumber: account.accountNumber,
        accountName: account.accountName,
      },
    };
  }

  async queue(request: ReturnRequest & { _id: Types.ObjectId }) {
    const existing = await this.refunds.findForReturn(request._id);
    if (existing) return existing;
    const input = await this.prepare(request).catch(async (error: unknown) => {
      const concurrent = await this.refunds.findForReturn(request._id);
      if (concurrent) return null;
      throw error;
    });
    return input
      ? this.refunds.createRequest(input)
      : this.refunds.findForReturn(request._id);
  }
}
