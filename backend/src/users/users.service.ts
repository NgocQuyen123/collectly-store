import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { UpdateProfileDto } from './dto/update-profile.dto';
import { User, UserDocument } from './schemas/user.schema';

@Injectable()
export class UsersService {
  constructor(@InjectModel(User.name) private readonly users: Model<UserDocument>) {}
  findByEmail(email: string) { return this.users.findOne({ email: email.toLowerCase() }).select('+passwordHash').exec(); }
  create(input: { name: string; email: string; passwordHash: string }) {
    return this.users.create({ ...input, email: input.email.toLowerCase(), role: 'customer' });
  }
  async findById(id: string) {
    const user = await this.users.findById(id).lean();
    if (!user) throw new NotFoundException('Không tìm thấy tài khoản');
    return user;
  }
  async updateProfile(id: string, dto: UpdateProfileDto) {
    const user = await this.users.findByIdAndUpdate(id, dto, { new: true, runValidators: true }).lean();
    if (!user) throw new NotFoundException('Không tìm thấy tài khoản');
    return user;
  }
}
