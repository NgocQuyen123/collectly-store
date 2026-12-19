import { AuthService } from './auth.service';

jest.mock('@nestjs/config', () => ({ ConfigService: class {} }));
jest.mock('../users/users.service', () => ({ UsersService: class {} }));
jest.mock('./email-verification.service', () => ({
  EmailVerificationService: class {},
}));
jest.mock('./facebook-identity.client', () => ({
  FacebookIdentityClient: class {},
}));
jest.mock('./google-identity.client', () => ({
  GoogleIdentityClient: class {},
}));
jest.mock('./staff-two-factor.service', () => ({
  StaffTwoFactorService: class {},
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

describe('AuthService.loginWithFacebook', () => {
  function setup(
    config: Record<string, string>,
    profile: object,
    user?: object,
  ) {
    const users = {
      findByEmail: jest.fn().mockResolvedValue(user ?? null),
      create: jest.fn().mockResolvedValue({
        id: 'new-id',
        name: 'Facebook User',
        role: 'customer',
        toObject: () => ({ name: 'Facebook User', role: 'customer' }),
      }),
    };
    const facebook = { verify: jest.fn().mockResolvedValue(profile) };
    const service = new AuthService(
      users as never,
      {} as never,
      {} as never,
      { get: (key: string) => config[key] } as never,
      facebook as never,
      { challengeIfRequired: jest.fn().mockResolvedValue(null) } as never,
    );
    return { service, users, facebook };
  }
  const configured = { FACEBOOK_APP_ID: 'app', FACEBOOK_APP_SECRET: 'secret' };

  it('rejects when Facebook login is not configured', async () => {
    const { service } = setup({}, {});
    await expect(service.loginWithFacebook('token-123456')).rejects.toThrow(
      'chưa được cấu hình',
    );
  });

  it('rejects a Facebook account without email', async () => {
    const { service } = setup(configured, { id: '1', name: 'A' });
    await expect(service.loginWithFacebook('token-123456')).rejects.toThrow(
      'không cung cấp email',
    );
  });

  it('staff login returns the two-factor challenge instead of a session', async () => {
    const users = {
      findByEmail: jest.fn().mockResolvedValue({
        id: 'staff-id',
        role: 'staff',
        emailVerified: true,
        status: 'active',
        toObject: () => ({ name: 'Nhân viên', role: 'staff' }),
      }),
    };
    const challenge = { twoFactorRequired: true, challengeId: 'c1' };
    const service = new AuthService(
      users as never,
      {} as never,
      {} as never,
      {
        get: (key: string) => configured[key as keyof typeof configured],
      } as never,
      { verify: jest.fn().mockResolvedValue({ email: 'nv@shop.vn' }) } as never,
      { challengeIfRequired: jest.fn().mockResolvedValue(challenge) } as never,
    );
    await expect(service.loginWithFacebook('token-123456')).resolves.toBe(
      challenge,
    );
  });

  it('creates a verified account for a new Facebook email', async () => {
    const { service, users } = setup(configured, {
      id: '1',
      name: 'Facebook User',
      email: 'FB@Example.com',
    });
    await service.loginWithFacebook('token-123456');
    expect(users.create).toHaveBeenCalledWith(
      expect.objectContaining({ email: 'fb@example.com', emailVerified: true }),
    );
  });
});
