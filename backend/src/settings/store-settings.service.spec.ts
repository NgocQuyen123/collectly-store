jest.mock('@nestjs/config', () => ({ ConfigService: class {} }));
jest.mock('@nestjs/mongoose', () => ({ InjectModel: () => () => undefined }));
jest.mock('../common/mail/mail.service', () => ({ MailService: class {} }));
jest.mock('./schemas/store-settings.schema', () => ({
  StoreSettingsRecord: class StoreSettingsRecord {},
}));

import type { ConfigService } from '@nestjs/config';
import type { Model } from 'mongoose';
import type { MailService } from '../common/mail/mail.service';
import type { StoreSettingsDocument } from './schemas/store-settings.schema';
import { intSetting, StoreSettingsService } from './store-settings.service';

describe('StoreSettingsService', () => {
  const findOne = jest.fn();
  const updateOne = jest.fn();
  const isConfigured = jest.fn();
  const env: Record<string, string | undefined> = {};
  const create = () =>
    new StoreSettingsService(
      { findOne, updateOne } as unknown as Model<StoreSettingsDocument>,
      { get: (key: string) => env[key] } as unknown as ConfigService,
      { isConfigured } as unknown as MailService,
    );
  const input = {
    lowStockThreshold: 3,
    lowStockAlert: false,
    orderExpireMinutes: 60,
    staffTwoFactor: true,
  };

  beforeEach(() => {
    jest.resetAllMocks();
    env.LOW_STOCK_THRESHOLD = '7';
    env.ORDER_EXPIRE_MINUTES = undefined;
    isConfigured.mockReturnValue(true);
  });

  it('chưa lưu gì → lấy mặc định từ .env', async () => {
    findOne.mockReturnValue({ lean: () => Promise.resolve(null) });
    await expect(create().get()).resolves.toEqual({
      lowStockThreshold: 7,
      lowStockAlert: true,
      orderExpireMinutes: 30,
      staffTwoFactor: false,
    });
  });

  it('giá trị trong DB ưu tiên hơn .env và được nhớ tạm', async () => {
    findOne.mockReturnValue({
      lean: () =>
        Promise.resolve({ lowStockThreshold: 2, staffTwoFactor: true }),
    });
    const service = create();
    const first = await service.get();
    await service.get();
    expect(first.lowStockThreshold).toBe(2);
    expect(first.staffTwoFactor).toBe(true);
    expect(findOne).toHaveBeenCalledTimes(1);
  });

  it('cập nhật xoá bộ nhớ tạm', async () => {
    findOne.mockReturnValue({ lean: () => Promise.resolve(null) });
    updateOne.mockResolvedValue({});
    const service = create();
    await service.get();
    await service.update(input, 'admin');
    expect(findOne).toHaveBeenCalledTimes(2);
  });

  it('không cho bật xác thực 2 lớp khi chưa cấu hình SMTP', async () => {
    isConfigured.mockReturnValue(false);
    await expect(create().update(input, 'admin')).rejects.toThrow('SMTP');
    expect(updateOne).not.toHaveBeenCalled();
  });

  it('chưa có SMTP vẫn lưu được khi tắt xác thực 2 lớp', async () => {
    isConfigured.mockReturnValue(false);
    findOne.mockReturnValue({ lean: () => Promise.resolve(null) });
    updateOne.mockResolvedValue({});
    await create().update({ ...input, staffTwoFactor: false }, 'admin');
    expect(updateOne).toHaveBeenCalledTimes(1);
  });

  it('intSetting bỏ giá trị sai', () => {
    expect(intSetting('abc', 5, 0, 10)).toBe(5);
    expect(intSetting('11', 5, 0, 10)).toBe(5);
    expect(intSetting('3', 5, 0, 10)).toBe(3);
  });
});
