import {
  HttpException,
  Logger,
  ServiceUnavailableException,
} from '@nestjs/common';
import { EmailVerificationService } from './email-verification.service';
import type { MailMessage } from '../common/mail/mail.service';

jest.mock('@nestjs/config', () => ({ ConfigService: class {} }));
jest.mock('@nestjs/mongoose', () => ({ InjectModel: () => () => undefined }));
jest.mock('./schemas/email-verification.schema', () => ({
  EmailVerification: class EmailVerification {},
}));
jest.mock('../users/users.service', () => ({ UsersService: class {} }));
jest.mock('../common/mail/mail.service', () => ({ MailService: class {} }));

describe('EmailVerificationService delivery', () => {
  const userId = '507f1f77bcf86cd799439011';
  const email = 'customer@example.com';

  function setup(sent: boolean) {
    const tokens = {
      deleteMany: jest.fn().mockResolvedValue({}),
      create: jest.fn().mockResolvedValue({}),
    };
    const users = {
      touchVerificationSentAt: jest.fn().mockResolvedValue(undefined),
      findByEmail: jest.fn().mockResolvedValue({
        id: userId,
        email,
        name: 'Khách hàng',
        emailVerified: false,
      }),
    };
    const mail = {
      trySend: jest
        .fn<Promise<boolean>, [MailMessage]>()
        .mockResolvedValue(sent),
    };
    const config = { get: () => 'http://localhost:3000' };
    const service = new EmailVerificationService(
      tokens as never,
      users as never,
      mail as never,
      config as never,
    );
    return { service, tokens, users, mail };
  }

  beforeEach(() => {
    jest.spyOn(Logger.prototype, 'warn').mockImplementation();
    jest.spyOn(Logger.prototype, 'log').mockImplementation();
  });
  afterEach(() => jest.restoreAllMocks());

  it('reports successful SMTP submission and sends the verification email', async () => {
    const { service, mail } = setup(true);
    await expect(service.issue(userId, email, 'Khách hàng')).resolves.toBe(
      true,
    );
    expect(mail.trySend).toHaveBeenCalledWith(
      expect.objectContaining({
        to: email,
      }),
    );
    expect(mail.trySend.mock.calls[0][0].text).toContain(
      'http://localhost:3000/xac-thuc-email?token=',
    );
  });

  it('reports failed delivery while retaining the unverified account flow', async () => {
    const { service, tokens, users } = setup(false);
    await expect(service.issue(userId, email, 'Khách hàng')).resolves.toBe(
      false,
    );
    expect(tokens.create).toHaveBeenCalledTimes(1);
    expect(users.touchVerificationSentAt).toHaveBeenCalledWith(
      userId,
      expect.any(Date),
    );
  });

  it('does not report a successful resend when SMTP fails', async () => {
    const { service } = setup(false);
    await expect(service.resend(email)).rejects.toBeInstanceOf(
      ServiceUnavailableException,
    );
  });

  it('allows resending for an existing unverified account', async () => {
    const { service, mail } = setup(true);
    await expect(service.resend(email)).resolves.toEqual({
      message: 'Nếu tài khoản chưa xác thực, email mới đã được gửi.',
    });
    expect(mail.trySend).toHaveBeenCalledTimes(1);
  });

  it('keeps the resend cooldown after an attempted delivery', async () => {
    const { service, users, mail } = setup(false);
    users.findByEmail.mockResolvedValue({
      id: userId,
      email,
      name: 'Khách hàng',
      emailVerified: false,
      emailVerificationSentAt: new Date(),
    });
    await expect(service.resend(email)).rejects.toBeInstanceOf(HttpException);
    expect(mail.trySend).not.toHaveBeenCalled();
  });

  it('keeps the neutral response for an unknown email without sending mail', async () => {
    const { service, users, mail } = setup(true);
    users.findByEmail.mockResolvedValue(null);
    await expect(service.resend(email)).resolves.toEqual({
      message: 'Nếu tài khoản chưa xác thực, email mới đã được gửi.',
    });
    expect(mail.trySend).not.toHaveBeenCalled();
  });
});
