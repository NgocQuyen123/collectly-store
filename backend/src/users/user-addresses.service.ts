import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { isValidObjectId, Model, Types } from 'mongoose';
import { AddressDto } from './dto/address.dto';
import { User, UserAddress, UserDocument } from './schemas/user.schema';

/** Sổ địa chỉ giao hàng nhúng trong document user (UC07). */
@Injectable()
export class UserAddressesService {
  constructor(
    @InjectModel(User.name) private readonly users: Model<UserDocument>,
  ) {}

  async list(userId: string) {
    const user = await this.users.findById(userId, { addresses: 1 }).lean();
    if (!user) throw new NotFoundException('Không tìm thấy tài khoản');
    return user.addresses ?? [];
  }

  async add(userId: string, dto: AddressDto) {
    const user = await this.load(userId);
    const address = { ...dto, _id: new Types.ObjectId() } as UserAddress;
    // Địa chỉ đầu tiên luôn là mặc định.
    const makeDefault = Boolean(dto.isDefault) || user.addresses.length === 0;
    if (makeDefault) user.addresses.forEach((item) => (item.isDefault = false));
    address.isDefault = makeDefault;
    user.addresses.push(address);
    await user.save();
    return user.addresses;
  }

  async update(userId: string, addressId: string, dto: AddressDto) {
    const user = await this.load(userId);
    const address = this.find(user, addressId);
    Object.assign(address, { ...dto, isDefault: address.isDefault });
    if (dto.isDefault) this.applyDefault(user, addressId);
    await user.save();
    return user.addresses;
  }

  async setDefault(userId: string, addressId: string) {
    const user = await this.load(userId);
    this.find(user, addressId);
    this.applyDefault(user, addressId);
    await user.save();
    return user.addresses;
  }

  /** Xóa địa chỉ; nếu là mặc định thì địa chỉ còn lại đầu tiên thành mặc định (UC07 4a). */
  async remove(userId: string, addressId: string) {
    const user = await this.load(userId);
    const address = this.find(user, addressId);
    const wasDefault = address.isDefault;
    user.addresses = user.addresses.filter(
      (item) => item._id?.toString() !== addressId,
    );
    if (wasDefault && user.addresses[0]) user.addresses[0].isDefault = true;
    await user.save();
    return user.addresses;
  }

  /** Địa chỉ mặc định (dùng cho nhãn miễn phí vận chuyển ở trang sản phẩm). */
  async findDefault(userId: string) {
    const addresses = await this.list(userId);
    return addresses.find((item) => item.isDefault) ?? addresses[0] ?? null;
  }

  private async load(userId: string) {
    const user = await this.users.findById(userId).exec();
    if (!user) throw new NotFoundException('Không tìm thấy tài khoản');
    return user;
  }

  private find(user: UserDocument, addressId: string) {
    const address = isValidObjectId(addressId)
      ? user.addresses.find((item) => item._id?.toString() === addressId)
      : undefined;
    if (!address) throw new NotFoundException('Không tìm thấy địa chỉ');
    return address;
  }

  private applyDefault(user: UserDocument, addressId: string) {
    user.addresses.forEach((item) => {
      item.isDefault = item._id?.toString() === addressId;
    });
  }
}
