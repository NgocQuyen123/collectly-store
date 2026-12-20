import { AuthService } from './auth.service';

jest.mock('@nestjs/config', () => ({ ConfigService: class {} }));
jest.mock('../users/users.service', () => ({ UsersService: class {} }));
jest.mock('./email-verification.service', () => ({
  EmailVerificationService: class {},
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

describe('AuthService.loginWithGoogle', () => {
  const configured = { GOOGLE_CLIENT_ID: 'client-id' };
  const claims = {
    aud: 'client-id',
    sub: 'g-1',
    email: 'GU@Example.com',
    email_verified: 'true',
    name: 'Google User',
  };

  function setup(
    config: Record<string, string>,
    verified: object,
    user?: object,
    challenge: object | null = null,
  ) {
    const users = {
      findByEmail: jest.fn().mockResolvedValue(user ?? null),
      create: jest.fn().mockResolvedValue({
        id: 'new-id',
        name: 'Google User',
        role: 'customer',
        toObject: () => ({ name: 'Google User', role: 'customer' }),
      }),
    };
    const google = { verify: jest.fn().mockResolvedValue(verified) };
    const service = new AuthService(
      users as never,
      {} as never,
      google,
      { get: (key: string) => config[key] } as never,
      { challengeIfRequired: jest.fn().mockResolvedValue(challenge) } as never,
    );
    return { service, users };
  }

  it('rejects when Google login is not configured', async () => {
    const { service } = setup({}, claims);
    await expect(service.loginWithGoogle('credential-12345')).rejects.toThrow(
      'chưa được cấu hình',
    );
  });

  it('rejects a token issued for another client id', async () => {
    const { service } = setup(configured, { ...claims, aud: 'other' });
    await expect(service.loginWithGoogle('credential-12345')).rejects.toThrow(
      'Không thể xác minh tài khoản Google',
    );
  });

  it('rejects an unverified Google email', async () => {
    const { service } = setup(configured, {
      ...claims,
      email_verified: 'false',
    });
    await expect(service.loginWithGoogle('credential-12345')).rejects.toThrow(
      'Không thể xác minh tài khoản Google',
    );
  });

  it('staff login returns the two-factor challenge instead of a session', async () => {
    const challenge = { twoFactorRequired: true, challengeId: 'c1' };
    const { service } = setup(
      configured,
      claims,
      {
        id: 'staff-id',
        role: 'staff',
        emailVerified: true,
        status: 'active',
        toObject: () => ({ name: 'Nhân viên', role: 'staff' }),
      },
      challenge,
    );
    await expect(service.loginWithGoogle('credential-12345')).resolves.toBe(
      challenge,
    );
  });

  it('creates a verified account for a new Google email', async () => {
    const { service, users } = setup(configured, claims);
    await service.loginWithGoogle('credential-12345');
    expect(users.create).toHaveBeenCalledWith(
      expect.objectContaining({ email: 'gu@example.com', emailVerified: true }),
    );
  });
});
