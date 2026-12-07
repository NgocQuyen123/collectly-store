import {
  BadRequestException,
  ConflictException,
  Injectable,
  Logger,
  ServiceUnavailableException,
  UnauthorizedException,
} from '@nestjs/common';
import {
  createHmac,
  randomBytes,
  randomInt,
  scrypt as scryptCallback,
  timingSafeEqual,
} from 'node:crypto';
import { promisify } from 'node:util';
import { ConfigService } from '@nestjs/config';
import { signToken } from '../common/auth/jwt';
import { UsersService } from '../users/users.service';
import { LoginDto } from './dto/login.dto';
import { RegisterDto } from './dto/register.dto';
import { ForgotPasswordDto } from './dto/forgot-password.dto';
import { VerifyResetOtpDto } from './dto/verify-reset-otp.dto';
import { ResetPasswordDto } from './dto/reset-password.dto';
import { CreateAccountDto } from './dto/create-account.dto';
import { SmtpMailerService } from './smtp-mailer.service';

const scrypt = promisify(scryptCallback);

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  constructor(
    private readonly users: UsersService,
    private readonly mailer: SmtpMailerService,
    private readonly config: ConfigService,
  ) {}

  private async hashPassword(password: string) {
    const salt = randomBytes(16).toString('hex');
    const key = (await scrypt(password, salt, 64)) as Buffer;
    return `${salt}:${key.toString('hex')}`;
  }

  private async passwordMatches(password: string, stored: string) {
    const [salt, hash] = stored.split(':');
    if (!salt || !hash) return false;
    const expected = Buffer.from(hash, 'hex');
    const actual = (await scrypt(password, salt, expected.length)) as Buffer;
    return (
      expected.length === actual.length && timingSafeEqual(expected, actual)
    );
  }

  async register(dto: RegisterDto) {
    const user = await this.createUser(dto, 'customer');
    return this.session(user.id, user.name, user.email, user.role);
  }

  async createAccount(dto: CreateAccountDto) {
    const user = await this.createUser(dto, dto.role ?? 'customer');
    return {
      id: user.id,
      name: user.name,
      email: user.email,
      username: user.username,
      role: user.role,
    };
  }

  /** Kiểm tra định danh, băm mật khẩu và tạo user với quyền được chỉ định. */
  private async createUser(dto: RegisterDto, role: 'customer' | 'admin') {
    const username = dto.username?.trim().toLowerCase();
    const email = dto.email?.trim().toLowerCase();
    if (Boolean(username) === Boolean(email))
      throw new BadRequestException('Vui lòng nhập username hoặc email');
    if (username && (await this.users.findByUsername(username)))
      throw new ConflictException('Username đã được sử dụng');
    if (email && (await this.users.findByEmail(email)))
      throw new ConflictException('Email đã được sử dụng');
    const name = dto.name?.trim() || username || email!.split('@')[0];
    return this.users.createAccount({
      name,
      username,
      email,
      passwordHash: await this.hashPassword(dto.password),
      role,
    });
  }

  async registerWithGoogle(credential: string) {
    const clientId = this.config.get<string>('GOOGLE_CLIENT_ID');
    if (!clientId)
      throw new BadRequestException('Google đăng ký chưa được cấu hình');
    if (!credential) throw new BadRequestException('Thiếu thông tin Google');

    const response = await fetch(
      `https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(credential)}`,
    );
    if (!response.ok)
      throw new UnauthorizedException('Thông tin Google không hợp lệ');
    const claims = (await response.json()) as {
      aud?: string;
      sub?: string;
      email?: string;
      email_verified?: string;
      name?: string;
    };
    if (
      claims.aud !== clientId ||
      !claims.sub ||
      !claims.email ||
      claims.email_verified !== 'true'
    ) {
      throw new UnauthorizedException('Không thể xác minh tài khoản Google');
    }

    let user = await this.users.findByEmail(claims.email);
    if (!user) {
      user = await this.users.create({
        name: claims.name?.trim() || claims.email.split('@')[0],
        email: claims.email,
        passwordHash: await this.hashPassword(randomBytes(32).toString('hex')),
      });
    }
    return this.session(user.id, user.name, user.email, user.role);
  }

  async login(dto: LoginDto) {
    const username = dto.username?.trim().toLowerCase();
    const email = dto.email?.trim().toLowerCase();
    if (Boolean(username) === Boolean(email))
      throw new BadRequestException('Vui lòng nhập username hoặc email');
    const user = username
      ? await this.users.findByUsername(username)
      : await this.users.findByEmail(email!);
    if (
      !user ||
      !(await this.passwordMatches(dto.password, user.passwordHash))
    ) {
      throw new UnauthorizedException(
        'Username/email hoặc mật khẩu không đúng',
      );
    }
    return this.session(user.id, user.name, user.email, user.role);
  }

  async requestPasswordReset(dto: ForgotPasswordDto) {
    const email = dto.email.trim().toLowerCase();
    const user = await this.users.findForPasswordReset(email);
    const response = {
      message: 'Nếu email đã đăng ký, mã xác minh sẽ được gửi đến hộp thư.',
    };
    if (!user?.email) return response;

    const now = new Date();
    if (
      user.passwordResetOtpSentAt &&
      now.getTime() - user.passwordResetOtpSentAt.getTime() < 60_000
    ) {
      return response;
    }

    const code = String(randomInt(100_000, 1_000_000));
    await this.users.issuePasswordResetOtp(
      user.id,
      this.passwordResetOtpHash(code),
      new Date(now.getTime() + 10 * 60_000),
      now,
    );
    try {
      await this.mailer.sendPasswordResetCode(email, user.name, code);
    } catch (error) {
      this.logger.error(
        `Password reset email delivery failed: ${error instanceof Error ? error.message : 'Unknown SMTP error'}`,
      );
      await this.users.clearPasswordResetOtp(user.id);
      throw new ServiceUnavailableException(
        'Không gửi được email. Hãy kiểm tra cấu hình SMTP trong backend/.env.',
      );
    }
    return response;
  }

  async verifyPasswordResetOtp(dto: VerifyResetOtpDto) {
    await this.getUserWithValidResetOtp(dto.email, dto.code);
    return { verified: true };
  }

  async resetPassword(dto: ResetPasswordDto) {
    const user = await this.getUserWithValidResetOtp(dto.email, dto.code);
    const result = await this.users.consumePasswordResetOtp(
      user.id,
      this.passwordResetOtpHash(dto.code),
      new Date(),
      await this.hashPassword(dto.password),
    );
    if (result.modifiedCount !== 1)
      throw new BadRequestException(
        'Mã xác minh không hợp lệ hoặc đã hết hạn.',
      );
    return {
      message:
        'Mật khẩu đã được cập nhật. Bạn có thể đăng nhập bằng mật khẩu mới.',
    };
  }

  private async getUserWithValidResetOtp(emailInput: string, code: string) {
    const email = emailInput.trim().toLowerCase();
    const user = await this.users.findForPasswordReset(email);
    const now = new Date();
    if (
      !user ||
      !user.passwordResetOtpHash ||
      !user.passwordResetOtpExpiresAt ||
      user.passwordResetOtpExpiresAt <= now ||
      (user.passwordResetOtpAttempts ?? 0) >= 5
    ) {
      if (user && (user.passwordResetOtpAttempts ?? 0) >= 5)
        await this.users.clearPasswordResetOtp(user.id);
      throw new BadRequestException(
        'Mã xác minh không hợp lệ hoặc đã hết hạn.',
      );
    }

    const expected = Buffer.from(user.passwordResetOtpHash, 'hex');
    const actual = Buffer.from(this.passwordResetOtpHash(code), 'hex');
    if (
      expected.length !== actual.length ||
      !timingSafeEqual(expected, actual)
    ) {
      const updated = await this.users.incrementPasswordResetOtpAttempts(
        user.id,
      );
      if ((updated?.passwordResetOtpAttempts ?? 0) >= 5)
        await this.users.clearPasswordResetOtp(user.id);
      throw new BadRequestException(
        'Mã xác minh không hợp lệ hoặc đã hết hạn.',
      );
    }
    return user;
  }

  private passwordResetOtpHash(code: string) {
    const secret =
      this.config.get<string>('OTP_HASH_SECRET') ||
      this.config.get<string>('JWT_SECRET');
    if (!secret)
      throw new ServiceUnavailableException(
        'Thiếu JWT_SECRET hoặc OTP_HASH_SECRET trong backend/.env.',
      );
    return createHmac('sha256', secret).update(code).digest('hex');
  }

  private session(
    id: string,
    name: string,
    email: string | undefined,
    role: 'customer' | 'admin',
  ) {
    return {
      accessToken: signToken(id, role),
      user: { id, name, email, role },
    };
  }
}
