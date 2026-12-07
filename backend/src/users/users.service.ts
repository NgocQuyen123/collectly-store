import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { UpdateProfileDto } from './dto/update-profile.dto';
import { User, UserDocument } from './schemas/user.schema';

@Injectable()
export class UsersService {
  constructor(
    @InjectModel(User.name) private readonly users: Model<UserDocument>,
  ) {}
  findByEmail(email: string) {
    return this.users
      .findOne({ email: email.toLowerCase() })
      .select('+passwordHash')
      .exec();
  }
  findByUsername(username: string) {
    return this.users
      .findOne({ username: username.toLowerCase() })
      .select('+passwordHash')
      .exec();
  }
  findForPasswordReset(email: string) {
    return this.users
      .findOne({ email: email.toLowerCase() })
      .select(
        '+passwordResetOtpHash +passwordResetOtpExpiresAt +passwordResetOtpSentAt +passwordResetOtpAttempts',
      )
      .exec();
  }
  issuePasswordResetOtp(
    id: string,
    otpHash: string,
    expiresAt: Date,
    sentAt: Date,
  ) {
    return this.users
      .updateOne(
        { _id: id },
        {
          $set: {
            passwordResetOtpHash: otpHash,
            passwordResetOtpExpiresAt: expiresAt,
            passwordResetOtpSentAt: sentAt,
            passwordResetOtpAttempts: 0,
          },
        },
      )
      .exec();
  }
  incrementPasswordResetOtpAttempts(id: string) {
    return this.users
      .findByIdAndUpdate(
        id,
        { $inc: { passwordResetOtpAttempts: 1 } },
        { new: true },
      )
      .select(
        '+passwordResetOtpHash +passwordResetOtpExpiresAt +passwordResetOtpSentAt +passwordResetOtpAttempts',
      )
      .exec();
  }
  clearPasswordResetOtp(id: string) {
    return this.users
      .updateOne(
        { _id: id },
        {
          $unset: {
            passwordResetOtpHash: 1,
            passwordResetOtpExpiresAt: 1,
            passwordResetOtpSentAt: 1,
            passwordResetOtpAttempts: 1,
          },
        },
      )
      .exec();
  }
  consumePasswordResetOtp(
    id: string,
    otpHash: string,
    now: Date,
    passwordHash: string,
  ) {
    return this.users
      .updateOne(
        {
          _id: id,
          passwordResetOtpHash: otpHash,
          passwordResetOtpExpiresAt: { $gt: now },
          passwordResetOtpAttempts: { $lt: 5 },
        },
        {
          $set: { passwordHash },
          $unset: {
            passwordResetOtpHash: 1,
            passwordResetOtpExpiresAt: 1,
            passwordResetOtpSentAt: 1,
            passwordResetOtpAttempts: 1,
          },
        },
      )
      .exec();
  }
  create(input: {
    name: string;
    email?: string;
    username?: string;
    passwordHash: string;
  }) {
    return this.users.create({
      ...input,
      email: input.email?.toLowerCase(),
      username: input.username?.toLowerCase(),
      role: 'customer',
    });
  }
  findAllAccounts() {
    return this.users
      .find({}, { name: 1, email: 1, username: 1, role: 1, createdAt: 1 })
      .sort({ createdAt: -1 })
      .lean();
  }
  findRoleById(id: string) {
    return this.users.findById(id, { role: 1 }).lean();
  }
  async updateAccountRole(
    id: string,
    role: 'customer' | 'admin',
    actorId: string,
  ) {
    if (id === actorId && role !== 'admin') {
      throw new ForbiddenException(
        'Bạn không thể tự hạ quyền tài khoản đang đăng nhập.',
      );
    }

    const account = await this.users.findById(id, { role: 1 }).lean();
    if (!account) throw new NotFoundException('Không tìm thấy tài khoản.');

    if (account.role === 'admin' && role === 'customer') {
      const adminCount = await this.users
        .countDocuments({ role: 'admin' })
        .exec();
      if (adminCount <= 1)
        throw new ConflictException(
          'Không thể hạ quyền quản trị viên cuối cùng.',
        );
    }

    const updated = await this.users
      .findByIdAndUpdate(
        id,
        { $set: { role } },
        {
          new: true,
          runValidators: true,
          projection: { name: 1, email: 1, username: 1, role: 1 },
        },
      )
      .lean();
    if (!updated) throw new NotFoundException('Không tìm thấy tài khoản.');
    return updated;
  }
  deleteAccounts(ids: string[], protectedUserId: string) {
    return this.users
      .deleteMany({
        _id: { $in: ids, $ne: protectedUserId },
      })
      .exec();
  }
  createAccount(input: {
    name: string;
    email?: string;
    username?: string;
    passwordHash: string;
    role: 'customer' | 'admin';
  }) {
    return this.users.create({
      ...input,
      email: input.email?.toLowerCase(),
      username: input.username?.toLowerCase(),
    });
  }
  async findById(id: string) {
    const user = await this.users.findById(id).lean();
    if (!user) throw new NotFoundException('Không tìm thấy tài khoản');
    return user;
  }
  async updateProfile(id: string, dto: UpdateProfileDto) {
    const user = await this.users
      .findByIdAndUpdate(id, dto, { new: true, runValidators: true })
      .lean();
    if (!user) throw new NotFoundException('Không tìm thấy tài khoản');
    return user;
  }
}
