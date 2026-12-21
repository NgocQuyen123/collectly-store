import {
  BadRequestException,
  ConflictException,
  Injectable,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { randomBytes } from 'node:crypto';
import { isValidObjectId, Model } from 'mongoose';
import { hashPassword } from '../common/auth/password';
import { escapeRegex } from '../common/query/pagination';
import { User, UserDocument } from './schemas/user.schema';

export type CustomerContact = { name: string; phone: string; email?: string };

/** Chuẩn hoá SĐT để so khớp: bỏ khoảng trắng, dấu chấm, gạch; +84 → 0. */
export function normalizePhone(phone: string) {
  const digits = phone.replace(/[\s.\-()]/g, '');
  return digits.startsWith('+84') ? `0${digits.slice(3)}` : digits;
}

function assertActive(status?: string) {
  if (status === 'locked')
    throw new ConflictException(
      'Tài khoản khách hàng đang bị khoá, hãy mở khoá trước khi tạo đơn.',
    );
}

/**
 * Khách cho đơn tạo tay (khách gọi điện / Zalo / mua tại quầy): dùng tài khoản có sẵn theo email hoặc SĐT,
 * chưa có thì tạo hồ sơ khách (mật khẩu ngẫu nhiên — khách muốn đăng nhập thì dùng "Quên mật khẩu").
 */
@Injectable()
export class CustomerAccountsService {
  constructor(
    @InjectModel(User.name) private readonly users: Model<UserDocument>,
  ) {}

  /** Tìm nhanh khách theo tên / SĐT / email (trang tạo đơn tay), kèm địa chỉ mặc định để điền sẵn. */
  async search(term: string) {
    const text = term.trim();
    if (text.length < 2) return [];
    const pattern = new RegExp(escapeRegex(text), 'i');
    const phone = normalizePhone(text);
    const customers = await this.users
      .find(
        {
          role: 'customer',
          $or: [
            { name: pattern },
            { email: pattern },
            { phone: new RegExp(escapeRegex(phone), 'i') },
          ],
        },
        { name: 1, email: 1, phone: 1, status: 1, addresses: 1 },
      )
      .sort({ createdAt: -1 })
      .limit(8)
      .lean();
    return customers.map((customer) => ({
      _id: customer._id,
      name: customer.name,
      email: customer.email,
      phone: customer.phone,
      locked: customer.status === 'locked',
      address:
        customer.addresses?.find((address) => address.isDefault) ??
        customer.addresses?.[0],
    }));
  }

  async findCustomer(id: string) {
    if (!isValidObjectId(id))
      throw new BadRequestException('Khách hàng không hợp lệ');
    const customer = await this.users
      .findOne(
        { _id: id, role: 'customer' },
        { name: 1, email: 1, phone: 1, status: 1 },
      )
      .lean();
    if (!customer) throw new BadRequestException('Không tìm thấy khách hàng');
    assertActive(customer.status);
    return customer;
  }

  async findOrCreate(contact: CustomerContact) {
    const name = contact.name.trim();
    const phone = normalizePhone(contact.phone);
    const email = contact.email?.trim().toLowerCase() || undefined;
    if (!name || !phone)
      throw new BadRequestException('Vui lòng nhập tên và SĐT khách hàng');

    if (email) {
      const byEmail = await this.users
        .findOne({ email }, { name: 1, email: 1, phone: 1, role: 1, status: 1 })
        .lean();
      if (byEmail && byEmail.role !== 'customer')
        throw new ConflictException(
          'Email này thuộc tài khoản nhân viên, hãy dùng email khác.',
        );
      if (byEmail) {
        assertActive(byEmail.status);
        return { ...byEmail, created: false };
      }
    }
    const byPhone = await this.users
      .findOne(
        { phone, role: 'customer' },
        { name: 1, email: 1, phone: 1, status: 1 },
      )
      .sort({ createdAt: -1 })
      .lean();
    if (byPhone) {
      assertActive(byPhone.status);
      return { ...byPhone, created: false };
    }

    const created = await this.users.create({
      name,
      phone,
      email,
      emailVerified: email ? true : undefined,
      passwordHash: await hashPassword(randomBytes(24).toString('hex')),
      role: 'customer',
    });
    return {
      _id: created._id,
      name: created.name,
      email: created.email,
      phone: created.phone,
      created: true,
    };
  }
}
