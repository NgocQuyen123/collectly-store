import {
  BadRequestException,
  Injectable,
  Logger,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createHmac, randomInt, timingSafeEqual } from 'node:crypto';
import { hashPassword } from '../common/auth/password';
import { MailService } from '../common/mail/mail.service';
import { UsersService } from '../users/users.service';
import { passwordResetEmail } from './auth-emails';
import { ForgotPasswordDto } from './dto/forgot-password.dto';
import { ResetPasswordDto } from './dto/reset-password.dto';
import { VerifyResetOtpDto } from './dto/verify-reset-otp.dto';

const INVALID_OTP = 'Mã xác minh không hợp lệ hoặc đã hết hạn.';

/** Quên mật khẩu bằng OTP gửi qua email, hết hạn sau 10 phút (UC05). */
@Injectable()
export class PasswordResetService {
  private readonly logger = new Logger(PasswordResetService.name);

  constructor(
    private readonly users: UsersService,
    private readonly mail: MailService,
    private readonly config: ConfigService,
  ) {}

  async request(dto: ForgotPasswordDto) {
    const email = dto.email.trim().toLowerCase();
    const user = await this.users.findForPasswordReset(email);
    // Luôn trả cùng một câu để không lộ email nào đã đăng ký (UC05 1a).
    const response = { message: 'Đã gửi mã nếu email tồn tại trong hệ thống.' };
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
      this.otpHash(code),
      new Date(now.getTime() + 10 * 60_000),
      now,
    );
    try {
      await this.mail.send(passwordResetEmail(email, user.name, code));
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

  async verify(dto: VerifyResetOtpDto) {
    await this.userWithValidOtp(dto.email, dto.code);
    return { verified: true };
  }

  async reset(dto: ResetPasswordDto) {
    const user = await this.userWithValidOtp(dto.email, dto.code);
    const result = await this.users.consumePasswordResetOtp(
      user.id,
      this.otpHash(dto.code),
      new Date(),
      await hashPassword(dto.password),
    );
    if (result.modifiedCount !== 1) throw new BadRequestException(INVALID_OTP);
    return {
      message:
        'Mật khẩu đã được cập nhật. Bạn có thể đăng nhập bằng mật khẩu mới.',
    };
  }

  private async userWithValidOtp(emailInput: string, code: string) {
    const user = await this.users.findForPasswordReset(
      emailInput.trim().toLowerCase(),
    );
    const attempts = user?.passwordResetOtpAttempts ?? 0;
    if (
      !user?.passwordResetOtpHash ||
      !user.passwordResetOtpExpiresAt ||
      user.passwordResetOtpExpiresAt <= new Date() ||
      attempts >= 5
    ) {
      if (user && attempts >= 5)
        await this.users.clearPasswordResetOtp(user.id);
      throw new BadRequestException(INVALID_OTP);
    }
    const expected = Buffer.from(user.passwordResetOtpHash, 'hex');
    const actual = Buffer.from(this.otpHash(code), 'hex');
    if (
      expected.length !== actual.length ||
      !timingSafeEqual(expected, actual)
    ) {
      const updated = await this.users.incrementPasswordResetOtpAttempts(
        user.id,
      );
      if ((updated?.passwordResetOtpAttempts ?? 0) >= 5)
        await this.users.clearPasswordResetOtp(user.id);
      throw new BadRequestException(INVALID_OTP);
    }
    return user;
  }

  private otpHash(code: string) {
    const secret =
      this.config.get<string>('OTP_HASH_SECRET') ||
      this.config.get<string>('JWT_SECRET');
    if (!secret)
      throw new ServiceUnavailableException(
        'Thiếu JWT_SECRET hoặc OTP_HASH_SECRET trong backend/.env.',
      );
    return createHmac('sha256', secret).update(code).digest('hex');
  }
}
