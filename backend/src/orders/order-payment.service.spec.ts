import { OrderPaymentService } from './order-payment.service';

jest.mock('./order-code.service', () => ({ OrderCodeService: class {} }));
jest.mock('@nestjs/mongoose', () => ({
  InjectModel: () => () => undefined,
  Prop: () => () => undefined,
  Schema: () => () => undefined,
  SchemaFactory: { createForClass: () => ({ index: () => undefined }) },
}));

type Row = Record<string, unknown> | null;

function build(row: Row) {
  const model = {
    findOne: jest.fn(() => ({ lean: () => Promise.resolve(row) })),
  };
  const codes = { isValid: jest.fn(() => true) };
  const service = new OrderPaymentService(model as never, codes as never);
  return service;
}

describe('OrderPaymentService.getPaymentStatus', () => {
  const future = new Date(Date.now() + 60_000);

  it('báo đã thanh toán kèm số tiền', async () => {
    const service = build({
      paymentStatus: 'paid',
      status: 'pending',
      receivedAmount: 1000,
      totalPrice: 1000,
    });
    await expect(service.getPaymentStatus('ABC')).resolves.toMatchObject({
      status: 'paid',
      received: 1000,
      total: 1000,
    });
  });

  it('báo chuyển thiếu khi đã nhận một phần', async () => {
    const service = build({
      paymentStatus: 'pending',
      status: 'awaiting_payment',
      expiresAt: future,
      receivedAmount: 400,
      totalPrice: 1000,
    });
    await expect(service.getPaymentStatus('ABC')).resolves.toMatchObject({
      status: 'partial',
      received: 400,
      total: 1000,
    });
  });

  it('chưa nhận gì thì vẫn chờ', async () => {
    const service = build({
      paymentStatus: 'pending',
      status: 'awaiting_payment',
      expiresAt: future,
      totalPrice: 1000,
    });
    await expect(service.getPaymentStatus('ABC')).resolves.toMatchObject({
      status: 'pending',
      received: 0,
    });
  });

  it('quá hạn thì báo hết hạn', async () => {
    const service = build({
      paymentStatus: 'pending',
      status: 'awaiting_payment',
      expiresAt: new Date(Date.now() - 1000),
      totalPrice: 1000,
    });
    await expect(service.getPaymentStatus('ABC')).resolves.toMatchObject({
      status: 'expired',
    });
  });
});
