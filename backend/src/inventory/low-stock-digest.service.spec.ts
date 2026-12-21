import { LowStockDigestService } from './low-stock-digest.service';

jest.mock('@nestjs/mongoose', () => ({
  InjectModel: () => () => undefined,
  Prop: () => () => undefined,
  Schema: () => () => undefined,
  SchemaFactory: { createForClass: () => ({}) },
}));
jest.mock('../notifications/notifications.service', () => ({
  NotificationsService: class {},
}));
jest.mock('../products/product-stock.service', () => ({
  ProductStockService: class {},
}));
jest.mock('../settings/store-settings.service', () => ({
  StoreSettingsService: class {},
}));

function build(options: {
  alert?: boolean;
  total?: number;
  claimed?: boolean;
  duplicate?: boolean;
}) {
  const states = {
    findOneAndUpdate: jest.fn(() =>
      options.duplicate
        ? Promise.reject(Object.assign(new Error('E11000'), { code: 11000 }))
        : Promise.resolve(options.claimed === false ? null : { key: 'k' }),
    ),
  };
  const stock = {
    overview: jest.fn(() =>
      Promise.resolve({
        total: options.total ?? 0,
        data: [{ name: 'iPhone', sku: 'IP', stock: 4 }],
      }),
    ),
  };
  const settings = {
    get: jest.fn(() =>
      Promise.resolve({
        lowStockAlert: options.alert ?? true,
        lowStockThreshold: 5,
      }),
    ),
  };
  const notifications = {
    notifyStaff: jest.fn(() => Promise.resolve({})),
    emailInventoryStaff: jest.fn(() => Promise.resolve()),
  };
  const service = new LowStockDigestService(
    states as never,
    stock as never,
    settings as never,
    notifications as never,
  );
  return { service, states, notifications };
}

describe('LowStockDigestService.sendIfDue', () => {
  it('gửi thông báo web + email khi có hàng thấp và đã tới hạn', async () => {
    const { service, notifications } = build({ total: 2 });
    await expect(service.sendIfDue()).resolves.toBe(true);
    expect(notifications.notifyStaff).toHaveBeenCalledTimes(1);
    expect(notifications.emailInventoryStaff).toHaveBeenCalledTimes(1);
  });

  it('không gửi khi tắt cảnh báo trong Cài đặt', async () => {
    const { service, states, notifications } = build({
      alert: false,
      total: 2,
    });
    await expect(service.sendIfDue()).resolves.toBe(false);
    expect(states.findOneAndUpdate).not.toHaveBeenCalled();
    expect(notifications.notifyStaff).not.toHaveBeenCalled();
  });

  it('không gửi khi không có hàng thấp', async () => {
    const { service, states } = build({ total: 0 });
    await expect(service.sendIfDue()).resolves.toBe(false);
    expect(states.findOneAndUpdate).not.toHaveBeenCalled();
  });

  it('không gửi lặp khi chưa quá 24 giờ', async () => {
    const { service, notifications } = build({ total: 2, duplicate: true });
    await expect(service.sendIfDue()).resolves.toBe(false);
    expect(notifications.notifyStaff).not.toHaveBeenCalled();
  });
});
