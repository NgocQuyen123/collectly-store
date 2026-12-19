import { BadRequestException } from '@nestjs/common';
import {
  prorateReturnAmount,
  ReturnRefundService,
} from './return-refund.service';

jest.mock('../orders/order-lookup.service', () => ({
  OrderLookupService: class {},
}));
jest.mock('../refunds/refunds.service', () => ({ RefundsService: class {} }));

describe('Khoản hoàn sau khi duyệt trả hàng', () => {
  const request = {
    _id: '507f1f77bcf86cd799439011',
    orderId: '507f1f77bcf86cd799439012',
    orderCode: 'DH-TEST',
    userId: '507f1f77bcf86cd799439013',
    refundAmount: 90_000,
    refundAccount: {
      bankName: 'Ngân hàng',
      accountNumber: '00001',
      accountName: 'Khách A',
    },
    reason: 'Không đúng mô tả',
  };

  function setup(reserved: number) {
    const orders = {
      findById: jest.fn().mockResolvedValue({
        paymentStatus: 'paid',
        paymentMethod: 'cod',
        totalPrice: 100_000,
      }),
    };
    const refunds = {
      findForReturn: jest.fn().mockResolvedValue(null),
      totalForOrder: jest.fn().mockResolvedValue(reserved),
      createRequest: jest.fn().mockResolvedValue({ _id: 'refund' }),
    };
    return {
      service: new ReturnRefundService(orders as never, refunds as never),
      refunds,
    };
  }

  it('phân bổ giảm giá cho hàng trả, tính bằng số nguyên VND', () => {
    expect(prorateReturnAmount(90_000, 180_000, 10_001)).toBe(84_999);
    expect(prorateReturnAmount(180_000, 180_000, 10_001)).toBe(169_999);
  });

  it('giới hạn khoản hoàn bằng số còn được hoàn kể cả khoản chờ xử lý', async () => {
    const { service, refunds } = setup(40_000);
    await service.queue(request as never);
    expect(refunds.createRequest).toHaveBeenCalledWith(
      expect.objectContaining({
        amount: 60_000,
        returnRequestId: request._id,
        bankAccount: request.refundAccount,
      }),
    );
  });

  it('đồng bộ lại yêu cầu đã duyệt không tạo thêm khoản hoàn', async () => {
    const { service, refunds } = setup(100_000);
    refunds.findForReturn.mockResolvedValue({
      _id: 'refund',
      status: 'completed',
    });
    await expect(service.queue(request as never)).resolves.toEqual({
      _id: 'refund',
      status: 'completed',
    });
    expect(refunds.createRequest).not.toHaveBeenCalled();
  });

  it('chặn duyệt khi đơn không còn số tiền có thể hoàn', async () => {
    const { service, refunds } = setup(100_000);
    await expect(service.prepare(request as never)).rejects.toBeInstanceOf(
      BadRequestException,
    );
    expect(refunds.createRequest).not.toHaveBeenCalled();
  });
});
