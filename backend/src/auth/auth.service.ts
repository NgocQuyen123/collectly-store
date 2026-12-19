import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  HttpException,
  HttpStatus,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { randomBytes } from 'node:crypto';
import { ConfigService } from '@nestjs/config';
import { signToken, type UserRole } from '../common/auth/jwt';
import { hashPassword, passwordMatches } from '../common/auth/password';
import { UsersService } from '../users/users.service';
import { ChangePasswordDto } from './dto/change-password.dto';
import { LoginDto } from './dto/login.dto';
import { RegisterDto } from './dto/register.dto';
import { ResendLoginCodeDto, VerifyLoginCodeDto } from './dto/two-factor.dto';
import { FacebookIdentityClient } from './facebook-identity.client';
import { EmailVerificationService } from './email-verification.service';
import { GoogleIdentityClient } from './google-identity.client';
import { StaffTwoFactorService } from './staff-two-factor.service';

const MAX_FAILED_LOGINS = 5;
const LOGIN_LOCK_MS = 15 * 60_000;

type SessionSource = {
  id: string;
  name: string;
  email?: string;
  role: UserRole;
  permissions?: string[];
  avatar?: string;
};

/** Đăng ký (UC01), đăng nhập (UC03), đăng nhập Google, đổi mật khẩu (UC06). */
@Injectable()
export class AuthService {
  constructor(
    private readonly users: UsersService,
    private readonly verification: EmailVerificationService,
    private readonly google: GoogleIdentityClient,
    private readonly config: ConfigService,
    private readonly facebook: FacebookIdentityClient,
    private readonly twoFactor: StaffTwoFactorService,
  ) {}

  /** Tạo tài khoản ở trạng thái chưa xác thực và gửi email xác thực (UC01 → UC02). */
  async register(dto: RegisterDto) {
    const email = dto.email.trim().toLowerCase();
    if (await this.users.findByEmail(email))
      throw new ConflictException('Email đã được sử dụng');
    if (await this.users.phoneInUse(dto.phone))
      throw new ConflictException('Số điện thoại đã được sử dụng');
    const user = await this.users.create({
      name: dto.name.trim(),
      email,
      phone: dto.phone.trim(),
      passwordHash: await hashPassword(dto.password),
      emailVerified: false,
    });
    const verificationEmailSent = await this.verification.issue(
      user.id,
      email,
      user.name,
    );
    return {
      message: verificationEmailSent
        ? 'Đăng ký thành công. Vui lòng kiểm tra email để xác thực tài khoản.'
        : 'Tài khoản đã được tạo nhưng chưa gửi được email xác thực. Vui lòng đến trang đăng nhập để gửi lại sau ít phút.',
      email,
      verificationEmailSent,
    };
  }

  async login(dto: LoginDto) {
    const username = dto.username?.trim().toLowerCase();
    const email = dto.email?.trim().toLowerCase();
    if (Boolean(username) === Boolean(email))
      throw new BadRequestException('Vui lòng nhập username hoặc email');
    const user = await this.users.findForLogin({ email, username });
    const invalid = new UnauthorizedException('Thông tin đăng nhập không đúng');
    if (!user) throw invalid;

    if (user.loginLockedUntil && user.loginLockedUntil > new Date()) {
      throw new HttpException(
        'Bạn đã nhập sai quá 5 lần. Vui lòng thử lại sau 15 phút.',
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }
    if (!(await passwordMatches(dto.password, user.passwordHash))) {
      const reachedLimit =
        (user.failedLoginAttempts ?? 0) + 1 >= MAX_FAILED_LOGINS;
      await this.users.recordFailedLogin(
        user.id,
        reachedLimit ? new Date(Date.now() + LOGIN_LOCK_MS) : undefined,
      );
      throw invalid;
    }
    if (user.status === 'locked') {
      throw new ForbiddenException(
        `Tài khoản đã bị khóa${user.lockReason ? `: ${user.lockReason}` : ''}.`,
      );
    }
    if (user.emailVerified === false) {
      throw new ForbiddenException({
        statusCode: 403,
        code: 'EMAIL_NOT_VERIFIED',
        message:
          'Tài khoản chưa xác thực email. Vui lòng kiểm tra hộp thư hoặc gửi lại email xác thực.',
      });
    }
    await this.users.resetFailedLogins(user.id);
    return this.finishLogin({ ...user.toObject(), id: user.id });
  }

  /** Bước 2 của đăng nhập quản trị: đúng mã email mới cấp phiên. */
  async verifyLoginCode(dto: VerifyLoginCodeDto) {
    const userId = await this.twoFactor.verify(dto.challengeId, dto.code);
    const user = await this.users.findById(userId);
    if (user.status === 'locked')
      throw new ForbiddenException('Tài khoản đã bị khóa.');
    return this.session({ ...user, id: userId });
  }

  resendLoginCode(dto: ResendLoginCodeDto) {
    return this.twoFactor.resend(dto.challengeId);
  }

  /** Tài khoản quản trị khi bật xác thực 2 lớp → trả challenge thay vì phiên đăng nhập. */
  private async finishLogin(user: SessionSource) {
    const challenge = await this.twoFactor.challengeIfRequired(user);
    return challenge ?? this.session(user);
  }

  /** Đăng nhập/đăng ký bằng Google (UC03 1a): email Google đã được xác thực. */
  async loginWithGoogle(credential: string) {
    const clientId = this.config.get<string>('GOOGLE_CLIENT_ID');
    if (!clientId)
      throw new BadRequestException('Đăng nhập Google chưa được cấu hình');
    const claims = await this.google.verify(credential);
    if (
      claims.aud !== clientId ||
      !claims.sub ||
      !claims.email ||
      claims.email_verified !== 'true'
    ) {
      throw new UnauthorizedException('Không thể xác minh tài khoản Google');
    }
    return this.loginWithVerifiedEmail(
      claims.email,
      claims.name?.trim() || claims.email.split('@')[0],
    );
  }

  /** Đăng nhập/đăng ký bằng Facebook: server tự kiểm tra token với Graph API. */
  async loginWithFacebook(accessToken: string) {
    const appId = this.config.get<string>('FACEBOOK_APP_ID');
    const appSecret = this.config.get<string>('FACEBOOK_APP_SECRET');
    if (!appId || !appSecret)
      throw new BadRequestException('Đăng nhập Facebook chưa được cấu hình');
    const profile = await this.facebook.verify(accessToken, appId, appSecret);
    if (!profile.email)
      throw new BadRequestException(
        'Tài khoản Facebook không cung cấp email. Hãy cấp quyền email hoặc đăng ký bằng email.',
      );
    const email = profile.email.trim().toLowerCase();
    return this.loginWithVerifiedEmail(
      email,
      profile.name?.trim() || email.split('@')[0],
    );
  }

  /** Email đã được nhà cung cấp (Google/Facebook) xác minh: tìm hoặc tạo tài khoản rồi cấp phiên. */
  private async loginWithVerifiedEmail(rawEmail: string, name: string) {
    const email = rawEmail.trim().toLowerCase();
    let user = await this.users.findByEmail(email);
    if (!user) {
      user = await this.users.create({
        name,
        email,
        passwordHash: await hashPassword(randomBytes(32).toString('hex')),
        emailVerified: true,
      });
    } else if (user.emailVerified === false) {
      await this.users.markEmailVerified(user.id);
    }
    if (user.status === 'locked')
      throw new ForbiddenException('Tài khoản đã bị khóa.');
    return this.finishLogin({ ...user.toObject(), id: user.id });
  }

  async changePassword(userId: string, dto: ChangePasswordDto) {
    const user = await this.users.findWithPassword(userId);
    if (!user) throw new UnauthorizedException('Vui lòng đăng nhập');
    if (!(await passwordMatches(dto.currentPassword, user.passwordHash)))
      throw new BadRequestException('Mật khẩu hiện tại không đúng');
    await this.users.setPasswordHash(
      userId,
      await hashPassword(dto.newPassword),
    );
    return { message: 'Đã đổi mật khẩu.' };
  }

  private session(user: SessionSource) {
    return {
      accessToken: signToken(user.id, user.role),
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        permissions: user.role === 'staff' ? (user.permissions ?? []) : [],
        avatar: user.avatar ?? '',
      },
    };
  }
}
