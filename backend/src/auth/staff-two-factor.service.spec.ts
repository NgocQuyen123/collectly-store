jest.mock('@nestjs/mongoose', () => ({ InjectModel: () => () => undefined }));
jest.mock('@nestjs/config', () => ({ ConfigService: class {} }));
jest.mock('./schemas/login-challenge.schema', () => ({
  LoginChallenge: class LoginChallenge {},
}));
jest.mock('../common/mail/mail.service', () => ({ MailService: class {} }));
jest.mock('../settings/store-settings.service', () => ({
  StoreSettingsService: class {},
}));
jest.mock('../users/users.service', () => ({ UsersService: class {} }));

import { BadRequestException } from '@nestjs/common';
import { Types } from 'mongoose';
import { StaffTwoFactorService } from './staff-two-factor.service';

const staff = {
  id: new Types.ObjectId().toString(),
  role: 'staff',
  name: 'Hà',
  email: 'ha@shop.vn',
};

function setup(enabled: boolean) {
  const stored: { codeHash?: string } = {};
  const challengeId = new Types.ObjectId();
  const challenges = {
    deleteMany: jest.fn(() => Promise.resolve()),
    deleteOne: jest.fn(() => Promise.resolve()),
    create: jest.fn((doc: { codeHash: string }) => {
      stored.codeHash = doc.codeHash;
      return Promise.resolve({ ...doc, _id: challengeId });
    }),
    findById: jest.fn(() => ({
      lean: () =>
        Promise.resolve({
          _id: challengeId,
          userId: new Types.ObjectId(staff.id),
          codeHash: stored.codeHash,
          attempts: 0,
          sentAt: new Date(),
          expiresAt: new Date(Date.now() + 60_000),
        }),
    })),
    findByIdAndUpdate: jest.fn(() => ({
      lean: () => Promise.resolve({ attempts: 1 }),
    })),
    findOneAndDelete: jest.fn(() => ({
      lean: () => Promise.resolve({ userId: new Types.ObjectId(staff.id) }),
    })),
  };
  const mail = { send: jest.fn(() => Promise.resolve()) };
  const service = new StaffTwoFactorService(
    challenges as never,
    {
      get: jest.fn(() => Promise.resolve({ staffTwoFactor: enabled })),
    } as never,
    mail as never,
    { get: jest.fn(() => 'secret') } as never,
    {} as never,
  );
  return { service, challenges, mail };
}

const codeFrom = (mail: { send: jest.Mock }) => {
  const calls = mail.send.mock.calls as [{ text: string }][];
  return /(\d{6})/.exec(calls[0][0].text)?.[1] ?? '';
};

describe('StaffTwoFactorService', () => {
  it('không yêu cầu mã với khách hàng hoặc khi tắt trong cài đặt', async () => {
    const { service, mail } = setup(true);
    await expect(
      service.challengeIfRequired({ ...staff, role: 'customer' }),
    ).resolves.toBeNull();
    const off = setup(false);
    await expect(off.service.challengeIfRequired(staff)).resolves.toBeNull();
    expect(mail.send).not.toHaveBeenCalled();
  });

  it('gửi mã qua email, đúng mã thì trả id tài khoản', async () => {
    const { service, mail } = setup(true);
    const challenge = await service.challengeIfRequired(staff);
    expect(challenge).toMatchObject({
      twoFactorRequired: true,
      email: 'h***@shop.vn',
    });
    const code = codeFrom(mail);
    await expect(service.verify(challenge!.challengeId, code)).resolves.toBe(
      staff.id,
    );
  });

  it('sai mã thì tăng số lần thử và báo lỗi', async () => {
    const { service, challenges, mail } = setup(true);
    const challenge = await service.challengeIfRequired(staff);
    const wrong = codeFrom(mail) === '111111' ? '222222' : '111111';
    await expect(
      service.verify(challenge!.challengeId, wrong),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(challenges.findByIdAndUpdate).toHaveBeenCalled();
    expect(challenges.findOneAndDelete).not.toHaveBeenCalled();
  });
});
