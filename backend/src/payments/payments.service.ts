import { ConflictException, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { FixedWindowRateLimiter } from '../common/rate-limit/rate-limiter';
import { OrdersService } from '../orders/orders.service';
import type { OrderPaymentSummary } from '../orders/orders.types';
import type { OrderShippingInfo } from '../orders/schemas/order.schema';
import { CreatePaymentDto } from './dto/create-payment.dto';

export type PaymentResponse = {
  orderId: string;
  paymentMethod: 'bank' | 'cod';
  code: string;
  subtotal: number;
  discount: number;
  shippingFee: number;
  codAmount: number;
  amount: number;
  qrUrl?: string;
  bank?: string;
  accountNumber?: string;
  expiresAt?: Date;
  shipping?: OrderShippingInfo;
};

/** Tạo thanh toán cho đơn (chuyển khoản qua QR SePay hoặc COD). */
@Injectable()
export class PaymentsService {
  private readonly rateLimiter = new FixedWindowRateLimiter({
    limit: 10,
    windowMs: 60_000,
    message: 'Vui lòng thử tạo thanh toán lại sau một phút.',
  });

  constructor(
    private readonly orders: OrdersService,
    private readonly config: ConfigService,
  ) {}

  private get bankName() {
    return this.config.get<string>('BANK_NAME') || 'TPBank';
  }

  private get bankAccount() {
    return this.config.get<string>('BANK_ACCOUNT') || '00002346971';
  }

  /** Tạo đơn mới (`items`) hoặc thanh toán lại đơn có sẵn (`orderId`), rồi trả thông tin thanh toán. */
  async createPayment(
    dto: CreatePaymentDto,
    userId: string,
    rateLimitKey: string,
  ): Promise<PaymentResponse> {
    this.rateLimiter.consume(rateLimitKey || userId);
    if (Boolean(dto.orderId) === Boolean(dto.items)) {
      throw new ConflictException(
        'Chỉ gửi orderId hoặc items, không gửi đồng thời cả hai.',
      );
    }

    const paymentMethod = dto.paymentMethod ?? 'bank';
    if (dto.orderId) {
      const summary = await this.orders.preparePayment(dto.orderId, userId, {
        paymentMethod,
        source: dto.source,
        metadata: dto.metadata,
      });
      return this.toPaymentResponse(summary);
    }

    if (!dto.shippingAddress) {
      throw new ConflictException('Cần gửi địa chỉ giao hàng khi tạo đơn mới.');
    }
    const summary = await this.orders.create(
      {
        items: dto.items!,
        shippingAddress: dto.shippingAddress,
        paymentMethod,
        shipping: dto.shipping,
        couponCode: dto.couponCode,
        note: dto.note,
        source: dto.source,
        metadata: dto.metadata,
      },
      userId,
    );
    return this.toPaymentResponse(summary);
  }

  getPaymentStatus(code: string) {
    return this.orders.getPaymentStatus(code);
  }

  private toPaymentResponse(summary: OrderPaymentSummary): PaymentResponse {
    const {
      orderId,
      paymentMethod,
      code,
      subtotal,
      discount,
      shippingFee,
      amount,
      shipping,
    } = summary;
    if (paymentMethod === 'cod') {
      return {
        orderId,
        discount,
        paymentMethod: 'cod',
        code,
        subtotal,
        shippingFee,
        codAmount: summary.codAmount,
        amount,
        shipping,
      };
    }

    return {
      orderId,
      discount,
      paymentMethod: 'bank',
      code,
      subtotal,
      shippingFee,
      codAmount: 0,
      amount,
      qrUrl: this.makeQrUrl(amount, code),
      bank: this.bankName,
      accountNumber: this.bankAccount,
      expiresAt: summary.expiresAt,
      shipping,
    };
  }

  private makeQrUrl(amount: number, code: string) {
    const url = new URL('https://qr.sepay.vn/img');
    url.search = new URLSearchParams({
      acc: this.bankAccount,
      bank: this.bankName,
      amount: String(amount),
      des: code,
    }).toString();
    return url.toString();
  }
}
