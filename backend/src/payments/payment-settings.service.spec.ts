import { PaymentSettingsService } from './payment-settings.service';

jest.mock('@nestjs/config', () => ({ ConfigService: class {} }));
jest.mock('@nestjs/mongoose', () => ({ InjectModel: () => () => undefined }));
jest.mock('./schemas/payment-setting.schema', () => ({
  PaymentSetting: class PaymentSetting {},
}));

describe('PaymentSettingsService', () => {
  let saved: Record<string, string> | null = null;
  const model = {
    findOne: () => ({ lean: () => Promise.resolve(saved) }),
    updateOne: (_filter: unknown, update: { $set: Record<string, string> }) => {
      saved = { ...saved, ...update.$set };
      return Promise.resolve({});
    },
  };
  const env: Record<string, string> = {
    BANK_ACCOUNT: 'ENV123',
    SEPAY_WEBHOOK_SECRET: 'env-secret',
    JWT_SECRET: 'key',
  };
  const service = new PaymentSettingsService(
    model as never,
    { get: (name: string) => env[name] } as never,
  );

  beforeEach(() => {
    saved = null;
  });

  it('falls back to environment values', async () => {
    await expect(service.getBank()).resolves.toEqual({
      bankName: 'TPBank',
      bankAccount: 'ENV123',
    });
    await expect(service.getWebhookSecret()).resolves.toBe('env-secret');
  });

  it('stores the secret encrypted and never returns it', async () => {
    const view = await service.update({
      bankName: 'MBBank',
      bankAccount: '999888',
      webhookSecret: 'db-secret-1234',
    });

    expect(saved?.webhookSecretEncrypted).not.toContain('db-secret');
    expect(JSON.stringify(view)).not.toContain('db-secret');
    expect(view).toMatchObject({
      bankAccount: '999888',
      secretSource: 'database',
      secretHint: '••••1234',
    });
    await expect(service.getWebhookSecret()).resolves.toBe('db-secret-1234');
  });

  it('keeps the current secret when the field is left empty', async () => {
    await service.update({
      bankName: 'A',
      bankAccount: '1111',
      webhookSecret: 'keep-me',
    });
    await service.update({ bankName: 'B', bankAccount: '2222' });
    await expect(service.getWebhookSecret()).resolves.toBe('keep-me');
  });
});
