import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { isValidObjectId, Model } from 'mongoose';
import { hashPassword } from '../common/auth/password';
import { escapeRegex, parsePagination } from '../common/query/pagination';
import {
  CreateStaffDto,
  ListUsersQueryDto,
  UpdatePermissionsDto,
  UpdateUserStatusDto,
} from './dto/admin-users.dto';
import { User, UserDocument } from './schemas/user.schema';

const LIST_FIELDS = {
  name: 1,
  email: 1,
  username: 1,
  phone: 1,
  avatar: 1,
  role: 1,
  permissions: 1,
  status: 1,
  lockReason: 1,
  emailVerified: 1,
  createdAt: 1,
};

/** Quản lý khách hàng (UC33) và nhân viên/phân quyền (UC39). */
@Injectable()
export class AdminUsersService {
  constructor(
    @InjectModel(User.name) private readonly users: Model<UserDocument>,
  ) {}

  async list(query: ListUsersQueryDto) {
    const { page, limit, skip } = parsePagination(query.page, query.limit);
    const filter: Record<string, unknown> = {};
    if (query.role) filter.role = query.role;
    if (query.status) filter.status = query.status;
    const search = query.search?.trim();
    if (search) {
      const expression = new RegExp(escapeRegex(search), 'i');
      filter.$or = [
        { name: expression },
        { email: expression },
        { phone: expression },
        { username: expression },
      ];
    }
    const [data, total] = await Promise.all([
      this.users
        .find(filter, LIST_FIELDS)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      this.users.countDocuments(filter).exec(),
    ]);
    return { data, total, page, limit };
  }

  async detail(id: string) {
    const user = isValidObjectId(id)
      ? await this.users
          .findById(id, { ...LIST_FIELDS, addresses: 1, lockedAt: 1 })
          .lean()
      : null;
    if (!user) throw new NotFoundException('Không tìm thấy tài khoản');
    return user;
  }

  /** Khóa/mở khóa; không cho tự khóa chính mình (UC33 3a) hay khóa admin cuối cùng. */
  async updateStatus(id: string, dto: UpdateUserStatusDto, actorId: string) {
    if (id === actorId)
      throw new ForbiddenException('Bạn không thể tự khóa tài khoản của mình.');
    const user = await this.detail(id);
    if (dto.status === 'locked' && !dto.reason?.trim())
      throw new BadRequestException('Vui lòng nhập lý do khóa tài khoản.');
    if (dto.status === 'locked' && user.role === 'admin') {
      const admins = await this.users
        .countDocuments({ role: 'admin', status: 'active' })
        .exec();
      if (admins <= 1)
        throw new ConflictException('Không thể khóa quản trị viên cuối cùng.');
    }
    const update =
      dto.status === 'locked'
        ? {
            $set: {
              status: 'locked',
              lockReason: dto.reason?.trim(),
              lockedAt: new Date(),
            },
          }
        : {
            $set: { status: 'active' },
            $unset: { lockReason: 1, lockedAt: 1 },
          };
    return this.users
      .findByIdAndUpdate(id, update, { new: true, projection: LIST_FIELDS })
      .lean();
  }

  async createStaff(dto: CreateStaffDto) {
    const email = dto.email.trim().toLowerCase();
    if (await this.users.exists({ email }))
      throw new ConflictException('Email đã được sử dụng');
    const created = await this.users.create({
      name: dto.name.trim(),
      email,
      passwordHash: await hashPassword(dto.password),
      role: 'staff',
      permissions: dto.permissions,
      emailVerified: true,
    });
    return this.detail(created.id);
  }

  async updatePermissions(id: string, dto: UpdatePermissionsDto) {
    const user = await this.detail(id);
    if (user.role !== 'staff')
      throw new BadRequestException('Chỉ phân quyền cho tài khoản nhân viên.');
    return this.users
      .findByIdAndUpdate(
        id,
        { $set: { permissions: dto.permissions } },
        { new: true, projection: LIST_FIELDS },
      )
      .lean();
  }
}
