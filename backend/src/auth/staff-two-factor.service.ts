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
import { createHmac, randomInt, timingSafeEqual } from 'node:crypto';
import { isValidObjectId, Model, Types } from 'mongoose';
import { MailService } from '../common/mail/mail.service';
import { StoreSettingsService } from '../settings/store-settings.service';
import { UsersService } from '../users/users.service';
import { loginCodeEmail } from './auth-emails';
import {
  LoginChallenge,
  LoginChallengeDocument,
} from './schemas/login-challenge.schema';
import { isStaffRole, maskEmail, resendWaitSeconds } from './two-factor';

const CODE_TTL_MS = 10 * 60_000;
const RESEND_COOLDOWN_MS = 60_000;
const MAX_ATTEMPTS = 5;
const EXPIRED = 'Mã đăng nhập đã hết hạn, vui lòng đăng nhập lại.';

export type TwoFactorChallenge = {
  twoFactorRequired: true;
  challengeId: string;
  email: string;
  expiresInSeconds: number;
};

type StaffAccount = { id: string; role: string; name: string; email?: string };

/**
 * Xác thực 2 lớp cho admin/nhân viên (bật/tắt trong Cài đặt chung):
 * đúng mật khẩu (hoặc Google/Facebook) → gửi mã 6 số qua email → nhập đúng mã mới cấp phiên.
 */
@Injectable()
export class StaffTwoFactorService {
  private readonly logger = new Logger(StaffTwoFactorService.name);

  constructor(
    @InjectModel(LoginChallenge.name)
    private readonly challenges: Model<LoginChallengeDocument>,
    private readonly settings: StoreSettingsService,
    private readonly mail: MailService,
    private readonly config: ConfigService,
    private readonly users: UsersService,
  ) {}

  /** Trả challenge nếu tài khoản cần mã email; null = cấp phiên luôn. */
  async challengeIfRequired(
    account: StaffAccount,
  ): Promise<TwoFactorChallenge | null> {
    if (!isStaffRole(account.role)) return null;
    const { staffTwoFactor } = await this.settings.get();
    if (!staffTwoFactor) return null;
    if (!account.email) {
      this.logger.warn(
        `Staff account ${account.id} has no email, skipping two-factor login.`,
      );
      return null;
    }
    const userId = new Types.ObjectId(account.id);
    await this.challenges.deleteMany({ userId });
    const code = this.newCode();
    const now = new Date();
    const challenge = await this.challenges.create({
      userId,
      codeHash: this.hash(code),
      sentAt: now,
      expiresAt: new Date(now.getTime() + CODE_TTL_MS),
    });
    await this.send(account.email, account.name, code, challenge._id);
    return {
      twoFactorRequired: true,
      challengeId: challenge._id.toString(),
      email: maskEmail(account.email),
      expiresInSeconds: CODE_TTL_MS / 1000,
    };
  }

  /** Kiểm mã; đúng → xoá challenge và trả id tài khoản để cấp phiên. Sai 5 lần → phải đăng nhập lại. */
  async verify(challengeId: string, code: string) {
    const challenge = await this.findActive(challengeId);
    const expected = Buffer.from(challenge.codeHash, 'hex');
    const actual = Buffer.from(this.hash(code.trim()), 'hex');
    if (
      expected.length !== actual.length ||
      !timingSafeEqual(expected, actual)
    ) {
      const updated = await this.challenges
        .findByIdAndUpdate(
          challenge._id,
          { $inc: { attempts: 1 } },
          { new: true },
        )
        .lean();
      if ((updated?.attempts ?? MAX_ATTEMPTS) >= MAX_ATTEMPTS) {
        await this.challenges.deleteOne({ _id: challenge._id });
        throw new BadRequestException(
          'Nhập sai mã quá 5 lần, vui lòng đăng nhập lại.',
        );
      }
      throw new BadRequestException('Mã đăng nhập không đúng.');
    }
    // Xoá có điều kiện: hai yêu cầu cùng lúc chỉ một cái dùng được mã.
    const consumed = await this.challenges
      .findOneAndDelete({ _id: challenge._id, codeHash: challenge.codeHash })
      .lean();
    if (!consumed) throw new BadRequestException(EXPIRED);
    return consumed.userId.toString();
  }

  /** Gửi lại mã mới (chờ 60 giây giữa hai lần gửi). */
  async resend(challengeId: string) {
    const challenge = await this.findActive(challengeId);
    const now = new Date();
    const wait = resendWaitSeconds(challenge.sentAt, now, RESEND_COOLDOWN_MS);
    if (wait > 0)
      throw new HttpException(
        `Vui lòng đợi ${wait} giây trước khi gửi lại mã.`,
        HttpStatus.TOO_MANY_REQUESTS,
      );
    const [account] = await this.users.findContacts([
      challenge.userId.toString(),
    ]);
    if (!account?.email) throw new BadRequestException(EXPIRED);
    const code = this.newCode();
    await this.challenges.updateOne(
      { _id: challenge._id },
      {
        $set: {
          codeHash: this.hash(code),
          attempts: 0,
          sentAt: now,
          expiresAt: new Date(now.getTime() + CODE_TTL_MS),
        },
      },
    );
    await this.send(account.email, account.name, code, challenge._id);
    return {
      email: maskEmail(account.email),
      expiresInSeconds: CODE_TTL_MS / 1000,
    };
  }

  private async findActive(challengeId: string) {
    if (!isValidObjectId(challengeId)) throw new BadRequestException(EXPIRED);
    const challenge = await this.challenges.findById(challengeId).lean();
    if (!challenge || challenge.expiresAt <= new Date())
      throw new BadRequestException(EXPIRED);
    return challenge;
  }

  private async send(
    email: string,
    name: string,
    code: string,
    challengeId: Types.ObjectId,
  ) {
    try {
      await this.mail.send(loginCodeEmail(email, name, code));
    } catch (error) {
      this.logger.error(
        `Login code email failed: ${error instanceof Error ? error.message : 'Unknown SMTP error'}`,
      );
      await this.challenges.deleteOne({ _id: challengeId });
      throw new ServiceUnavailableException(
        'Không gửi được mã đăng nhập qua email. Kiểm tra cấu hình SMTP hoặc tạm tắt xác thực 2 lớp.',
      );
    }
  }

  private newCode() {
    return String(randomInt(100_000, 1_000_000));
  }

  private hash(code: string) {
    const secret =
      this.config.get<string>('OTP_HASH_SECRET') ||
      this.config.get<string>('JWT_SECRET');
    if (!secret)
      throw new ServiceUnavailableException(
        'Thiếu JWT_SECRET hoặc OTP_HASH_SECRET trong backend/.env.',
      );
    return createHmac('sha256', secret).update(`login:${code}`).digest('hex');
  }
}
