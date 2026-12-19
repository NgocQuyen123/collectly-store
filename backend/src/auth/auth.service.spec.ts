import { AuthService } from './auth.service';

jest.mock('@nestjs/config', () => ({ ConfigService: class {} }));
jest.mock('../users/users.service', () => ({ UsersService: class {} }));
jest.mock('./email-verification.service', () => ({
  EmailVerificationService: class {},
}));
jest.mock('./google-identity.client', () => ({
  GoogleIdentityClient: class {},
}));
jest.mock('../common/auth/jwt', () => ({ signToken: jest.fn() }));
jest.mock('../common/auth/password', () => ({
  hashPassword: jest.fn().mockResolvedValue('hashed-password'),
}));

describe('AuthService.register email delivery', () => {
  const input = {
    name: 'Khách hàng',
    email: 'customer@example.com',
    phone: '0901234567',
    password: 'TestPassword123',
  };

  function setup(sent: boolean) {
    const users = {
      findByEmail: jest.fn().mockResolvedValue(null),
      phoneInUse: jest.fn().mockResolvedValue(false),
      create: jest.fn().mockResolvedValue({ id: 'user-id', name: input.name }),
    };
    const verification = { issue: jest.fn().mockResolvedValue(sent) };
    const service = new AuthService(
      users as never,
      verification as never,
      {} as never,
      {} as never,
    );
    return { service, users, verification };
  }

  it('reports the created account and failed email delivery without asking to register again', async () => {
    const { service, users, verification } = setup(false);
    const result = await service.register(input);
    expect(result).toEqual({
      email: input.email,
      verificationEmailSent: false,
      message:
        'Tài khoản đã được tạo nhưng chưa gửi được email xác thực. Vui lòng đến trang đăng nhập để gửi lại sau ít phút.',
    });
    expect(users.create).toHaveBeenCalledWith(
      expect.objectContaining({ emailVerified: false }),
    );
    expect(verification.issue).toHaveBeenCalledWith(
      'user-id',
      input.email,
      input.name,
    );
  });

  it('reports successful email submission when the mail service succeeds', async () => {
    const { service } = setup(true);
    await expect(service.register(input)).resolves.toEqual({
      email: input.email,
      verificationEmailSent: true,
      message:
        'Đăng ký thành công. Vui lòng kiểm tra email để xác thực tài khoản.',
    });
  });
});
