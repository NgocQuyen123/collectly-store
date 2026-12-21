import {
  BadRequestException,
  HttpException,
  HttpStatus,
  Injectable,
  Logger,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectModel } from '@nestjs/mongoose';
import { createHash, randomBytes } from 'node:crypto';
import { Model, Types } from 'mongoose';
import { MailService } from '../common/mail/mail.service';
import { UsersService } from '../users/users.service';
import { verificationEmail } from './auth-emails';
import {
  EmailVerification,
  EmailVerificationDocument,
} from './schemas/email-verification.schema';

const TOKEN_TTL_MS = 24 * 60 * 60_000;
const RESEND_INTERVAL_MS = 60_000;

const hashToken = (token: string) =>
  createHash('sha256').update(token).digest('hex');

/** Xác thực email bằng đường dẫn có token (UC02). */
@Injectable()
export class EmailVerificationService {
  private readonly logger = new Logger(EmailVerificationService.name);

  constructor(
    @InjectModel(EmailVerification.name)
    private readonly tokens: Model<EmailVerificationDocument>,
    private readonly users: UsersService,
    private readonly mail: MailService,
    private readonly config: ConfigService,
  ) {}

  /** Tạo token mới (huỷ token cũ) và gửi email. Lỗi SMTP không làm hỏng đăng ký. */
  async issue(userId: string, email: string, name: string) {
    const token = randomBytes(32).toString('base64url');
    const now = new Date();
    await this.tokens.deleteMany({ userId: new Types.ObjectId(userId) });
    await this.tokens.create({
      userId: new Types.ObjectId(userId),
      tokenHash: hashToken(token),
      expiresAt: new Date(now.getTime() + TOKEN_TTL_MS),
    });
    await this.users.touchVerificationSentAt(userId, now);

    const frontendUrl = (
      this.config.get<string>('FRONTEND_URL') || 'http://localhost:3000'
    )
      .split(',')[0]
      .trim()
      .replace(/\/+$/, '');
    const link = `${frontendUrl}/xac-thuc-email?token=${token}`;
    const sent = await this.mail.trySend(verificationEmail(email, name, link));
    if (sent) this.logger.log('Máy chủ SMTP đã chấp nhận email xác thực.');
    // Môi trường dev chưa cấu hình SMTP: in link ra log để vẫn kích hoạt được tài khoản.
    if (!sent) this.logger.warn(`Link xác thực cho ${email}: ${link}`);
    return sent;
  }

  async verify(token: string) {
    const record = await this.tokens
      .findOne({ tokenHash: hashToken(token), expiresAt: { $gt: new Date() } })
      .lean();
    if (!record)
      throw new BadRequestException(
        'Đường dẫn xác thực không hợp lệ hoặc đã hết hạn.',
      );
    await this.users.markEmailVerified(record.userId.toString());
    await this.tokens.deleteMany({ userId: record.userId });
    return { message: 'Xác thực email thành công. Bạn có thể đăng nhập.' };
  }

  /** Gửi lại email, tối đa 1 lần mỗi 60 giây (UC02 2a). */
  async resend(emailInput: string) {
    const response = {
      message: 'Nếu tài khoản chưa xác thực, email mới đã được gửi.',
    };
    const user = await this.users.findByEmail(emailInput.trim());
    if (!user?.email || user.emailVerified !== false) return response;
    const lastSent = user.emailVerificationSentAt?.getTime() ?? 0;
    if (Date.now() - lastSent < RESEND_INTERVAL_MS) {
      throw new HttpException(
        'Vui lòng đợi 60 giây trước khi gửi lại email.',
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }
    const sent = await this.issue(user.id, user.email, user.name);
    if (!sent) {
      throw new ServiceUnavailableException(
        'Chưa gửi được email xác thực. Vui lòng thử lại sau ít phút.',
      );
    }
    return response;
  }
}
