import { ConflictException } from '@nestjs/common';
import type { OrdersService } from '../orders/orders.service';
import type { OrderPaymentSummary } from '../orders/orders.types';
import type { PaymentSettingsService } from './payment-settings.service';
import { PaymentsService } from './payments.service';

jest.mock('./payment-settings.service', () => ({
  PaymentSettingsService: class PaymentSettingsService {},
}));
jest.mock('../orders/orders.service', () => ({
  OrdersService: class OrdersService {},
}));

describe('PaymentsService', () => {
  const userId = '507f1f77bcf86cd799439022';
  const settings = {
    getBank: () =>
      Promise.resolve({ bankName: 'TPBank', bankAccount: '00002346971' }),
  } as unknown as PaymentSettingsService;

  function createService(summary: Partial<OrderPaymentSummary>) {
    const orders = {
      create: jest.fn().mockResolvedValue({
        orderId: 'o1',
        code: 'DHABCDEFGH',
        subtotal: 25_000_000,
        discount: 500_000,
        shippingFee: 30_000,
        codAmount: 0,
        amount: 24_530_000,
        ...summary,
      }),
      preparePayment: jest.fn(),
    };
    return {
      service: new PaymentsService(
        orders as unknown as OrdersService,
        settings,
      ),
      orders,
    };
  }

  const body = {
    items: [
      { productId: '507f1f77bcf86cd799439011', sku: 'IP16P-256', quantity: 1 },
    ],
    shippingAddress: {
      receiver: 'Nguyễn Văn A',
      phone: '0901234567',
      detail: '12 Nguyễn Trãi',
    },
    couponCode: 'SALE10',
  };

  it('builds a SePay QR for bank transfer with the discounted amount', async () => {
    const expiresAt = new Date(Date.now() + 30 * 60_000);
    const { service, orders } = createService({
      paymentMethod: 'bank',
      expiresAt,
    });
    const result = await service.createPayment(
      { ...body, paymentMethod: 'bank' },
      userId,
      userId,
    );

    expect(orders.create).toHaveBeenCalledWith(
      expect.objectContaining({ couponCode: 'SALE10', paymentMethod: 'bank' }),
      userId,
    );
    expect(result.qrUrl).toContain('amount=24530000');
    expect(result.qrUrl).toContain('des=DHABCDEFGH');
    expect(result.discount).toBe(500_000);
    expect(result.expiresAt).toBe(expiresAt);
  });

  it('skips QR for COD', async () => {
    const { service } = createService({
      paymentMethod: 'cod',
      codAmount: 24_530_000,
    });
    const result = await service.createPayment(
      { ...body, paymentMethod: 'cod' },
      userId,
      userId,
    );
    expect(result.qrUrl).toBeUndefined();
    expect(result.codAmount).toBe(24_530_000);
  });

  it('rejects sending both orderId and items', async () => {
    const { service } = createService({ paymentMethod: 'bank' });
    await expect(
      service.createPayment(
        { ...body, orderId: '507f1f77bcf86cd799439011' },
        userId,
        userId,
      ),
    ).rejects.toBeInstanceOf(ConflictException);
  });
});
