import { PaymentMatchingService } from './payment-matching.service';

jest.mock('@nestjs/config', () => ({ ConfigService: class {} }));
jest.mock('../invoices/invoices.service', () => ({
  InvoicesService: class {},
}));
jest.mock('../notifications/notifications.service', () => ({
  NotificationsService: class {},
}));
jest.mock('../orders/order-reconciliation.service', () => ({
  OrderReconciliationService: class {},
}));
jest.mock('../refunds/refunds.service', () => ({ RefundsService: class {} }));

describe('Thông báo chuyển khoản', () => {
  const order = {
    _id: 'order-id',
    userId: 'customer-id',
    code: 'DH100',
    totalPrice: 100_000,
  };
  const transfer = { transactionId: 'TX100', amount: 100_000, at: new Date() };

  function setup(amount: number, markedPaid: boolean) {
    const orders = {
      addReceived: jest.fn().mockResolvedValue({
        totalPrice: order.totalPrice,
        receivedAmount: amount,
      }),
      markPaid: jest.fn().mockResolvedValue(markedPaid),
      autoConfirm: jest.fn().mockResolvedValue(true),
      flagForManualReview: jest.fn().mockResolvedValue(undefined),
    };
    const notifications = {
      notifyUser: jest.fn().mockResolvedValue(undefined),
      notifyStaff: jest.fn().mockResolvedValue(undefined),
    };
    const invoices = {
      issueAndSendForOrder: jest.fn().mockResolvedValue(undefined),
    };
    const service = new PaymentMatchingService(
      orders as never,
      {} as never,
      notifications as never,
      invoices as never,
      { get: () => 'https://example.com' } as never,
    );
    return { service, notifications };
  }

  it('báo đúng người mua và tạo nội dung email khi nhận đủ tiền', async () => {
    const { service, notifications } = setup(100_000, true);
    await expect(service.match(order as never, transfer)).resolves.toEqual({
      matchStatus: 'matched',
    });
    const payload = {
      type: 'payment',
      title: 'Chuyển khoản thành công',
      link: '/tai-khoan/don-hang/order-id',
    };
    expect(notifications.notifyUser).toHaveBeenCalledTimes(1);
    expect(notifications.notifyUser).toHaveBeenCalledWith(
      order.userId,
      expect.objectContaining(payload),
      expect.any(Function),
    );
  });

  it('không báo thành công khi còn thiếu tiền hoặc giao dịch đã được xử lý', async () => {
    const underpaid = setup(50_000, false);
    await expect(
      underpaid.service.match(order as never, transfer),
    ).resolves.toMatchObject({ matchStatus: 'underpaid' });
    expect(underpaid.notifications.notifyUser).toHaveBeenCalledWith(
      order.userId,
      expect.objectContaining({ title: 'Thanh toán chưa đủ' }),
      undefined,
    );
    const processed = setup(100_000, false);
    await processed.service.match(order as never, transfer);
    expect(processed.notifications.notifyUser).not.toHaveBeenCalled();
  });
});
