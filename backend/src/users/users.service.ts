import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { isValidObjectId, Model, Types } from 'mongoose';
import type { UserRole } from '../common/auth/jwt';
import { CloudinaryService } from '../common/cloudinary/cloudinary.service';
import { escapeRegex } from '../common/query/pagination';
import { UpdateProfileDto } from './dto/update-profile.dto';
import { User, UserDocument } from './schemas/user.schema';
import 'multer';

const OTP_FIELDS =
  '+passwordResetOtpHash +passwordResetOtpExpiresAt +passwordResetOtpSentAt +passwordResetOtpAttempts';
const LOGIN_FIELDS = '+passwordHash +failedLoginAttempts +loginLockedUntil';
const AVATAR_MAX_BYTES = 2 * 1024 * 1024;
const PUBLIC_FIELDS = {
  passwordHash: 0,
  failedLoginAttempts: 0,
  loginLockedUntil: 0,
  emailVerificationSentAt: 0,
};

/**
 * Tài khoản người dùng: tra cứu cho xác thực, hồ sơ cá nhân (UC06), dữ liệu cho module khác.
 * Sổ địa chỉ → `UserAddressesService`; quản trị tài khoản → `AdminUsersService`.
 */
@Injectable()
export class UsersService {
  constructor(
    @InjectModel(User.name) private readonly users: Model<UserDocument>,
    private readonly cloudinary: CloudinaryService,
  ) {}

  // ---------- Xác thực ----------
  findForLogin(identity: { email?: string; username?: string }) {
    const filter = identity.email
      ? { email: identity.email.toLowerCase() }
      : { username: identity.username?.toLowerCase() };
    return this.users.findOne(filter).select(LOGIN_FIELDS).exec();
  }
  findByEmail(email: string) {
    return this.users
      .findOne({ email: email.toLowerCase() })
      .select('+passwordHash +emailVerificationSentAt')
      .exec();
  }
  findByUsername(username: string) {
    return this.users.findOne({ username: username.toLowerCase() }).exec();
  }
  async phoneInUse(phone: string) {
    if (!phone.trim()) return false;
    return Boolean(await this.users.exists({ phone: phone.trim() }));
  }
  findWithPassword(id: string) {
    return this.users.findById(id).select('+passwordHash').exec();
  }
  setPasswordHash(id: string, passwordHash: string) {
    return this.users.updateOne({ _id: id }, { $set: { passwordHash } }).exec();
  }
  recordFailedLogin(id: string, lockUntil?: Date) {
    return this.users
      .updateOne(
        { _id: id },
        lockUntil
          ? { $set: { failedLoginAttempts: 0, loginLockedUntil: lockUntil } }
          : { $inc: { failedLoginAttempts: 1 } },
      )
      .exec();
  }
  resetFailedLogins(id: string) {
    return this.users
      .updateOne(
        { _id: id },
        { $set: { failedLoginAttempts: 0 }, $unset: { loginLockedUntil: 1 } },
      )
      .exec();
  }
  markEmailVerified(id: string) {
    return this.users
      .updateOne({ _id: id }, { $set: { emailVerified: true } })
      .exec();
  }
  touchVerificationSentAt(id: string, at: Date) {
    return this.users
      .updateOne({ _id: id }, { $set: { emailVerificationSentAt: at } })
      .exec();
  }
  create(input: {
    name: string;
    email?: string;
    username?: string;
    phone?: string;
    passwordHash: string;
    role?: UserRole;
    permissions?: string[];
    emailVerified?: boolean;
  }) {
    return this.users.create({
      ...input,
      email: input.email?.toLowerCase(),
      username: input.username?.toLowerCase(),
      phone: input.phone?.trim() ?? '',
      role: input.role ?? 'customer',
    });
  }

  // ---------- Quên mật khẩu (OTP) ----------
  findForPasswordReset(email: string) {
    return this.users
      .findOne({ email: email.toLowerCase() })
      .select(OTP_FIELDS)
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
      .select(OTP_FIELDS)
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

  // ---------- Hồ sơ cá nhân (UC06) ----------
  async findById(id: string) {
    if (!isValidObjectId(id))
      throw new NotFoundException('Không tìm thấy tài khoản');
    const user = await this.users.findById(id, PUBLIC_FIELDS).lean();
    if (!user) throw new NotFoundException('Không tìm thấy tài khoản');
    return user;
  }
  findAccessById(id: string) {
    if (!isValidObjectId(id)) return Promise.resolve(null);
    return this.users
      .findById(id, { role: 1, permissions: 1, status: 1, name: 1 })
      .lean();
  }
  async updateProfile(id: string, dto: UpdateProfileDto) {
    if (dto.phone?.trim()) {
      const taken = await this.users.exists({
        phone: dto.phone.trim(),
        _id: { $ne: id },
      });
      if (taken)
        throw new BadRequestException('Số điện thoại đã được sử dụng.');
    }
    const user = await this.users
      .findByIdAndUpdate(
        id,
        { $set: dto },
        { new: true, runValidators: true, projection: PUBLIC_FIELDS },
      )
      .lean();
    if (!user) throw new NotFoundException('Không tìm thấy tài khoản');
    return user;
  }
  /** Ảnh đại diện: JPEG/PNG/WebP, tối đa 2MB (UC06 3b). */
  async updateAvatar(id: string, file?: Express.Multer.File) {
    if (file && file.size > AVATAR_MAX_BYTES) {
      throw new BadRequestException('Ảnh đại diện tối đa 2MB.');
    }
    const uploaded = await this.cloudinary.uploadImage(
      file,
      'collectly-store/avatars',
    );
    return this.users
      .findByIdAndUpdate(
        id,
        { $set: { avatar: uploaded.url } },
        { new: true, projection: PUBLIC_FIELDS },
      )
      .lean();
  }

  // ---------- Dữ liệu cho module khác ----------
  /** Tài khoản được phép đặt hàng: đang hoạt động và đã xác thực email (UC14). */
  async assertCanOrder(id: string) {
    const user = await this.users
      .findById(id, { status: 1, emailVerified: 1 })
      .lean();
    if (!user) throw new NotFoundException('Không tìm thấy tài khoản');
    if (user.status === 'locked')
      throw new BadRequestException('Tài khoản đã bị khóa.');
    if (user.emailVerified === false)
      throw new BadRequestException(
        'Vui lòng xác thực email trước khi đặt hàng.',
      );
  }
  findContacts(ids: string[]) {
    return this.users
      .find(
        {
          _id: {
            $in: ids
              .filter(isValidObjectId)
              .map((id) => new Types.ObjectId(id)),
          },
        },
        { name: 1, email: 1, phone: 1, role: 1 },
      )
      .lean();
  }

  findInventoryAlertContacts() {
    return this.users
      .find(
        {
          status: { $ne: 'locked' },
          email: { $type: 'string', $ne: '' },
          $or: [{ role: 'admin' }, { role: 'staff', permissions: 'inventory' }],
        },
        { email: 1 },
      )
      .lean();
  }
  async findActiveCustomerIds(provinceIds?: number[]) {
    const filter: Record<string, unknown> = {
      role: 'customer',
      status: 'active',
    };
    if (provinceIds?.length)
      filter['addresses.provinceId'] = { $in: provinceIds };
    const rows = await this.users.find(filter, { _id: 1 }).lean();
    return rows.map((row) => row._id.toString());
  }
  countNewCustomers(from: Date, to: Date) {
    return this.users
      .countDocuments({ role: 'customer', createdAt: { $gte: from, $lt: to } })
      .exec();
  }
  /** Khách hàng cho file xuất (lọc như trang Khách hàng), tối đa `limit` người mới nhất. */
  customersForExport(
    query: { status?: string; search?: string },
    limit = 20_000,
  ) {
    const filter: Record<string, unknown> = { role: 'customer' };
    if (query.status) filter.status = query.status;
    const search = query.search?.trim();
    if (search) {
      const expression = new RegExp(escapeRegex(search), 'i');
      filter.$or = [
        { name: expression },
        { email: expression },
        { phone: expression },
      ];
    }
    return this.users
      .find(filter, {
        name: 1,
        email: 1,
        phone: 1,
        status: 1,
        emailVerified: 1,
        createdAt: 1,
        addresses: 1,
      })
      .sort({ createdAt: -1 })
      .limit(limit)
      .lean();
  }
}
