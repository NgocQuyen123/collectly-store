jest.mock('@nestjs/mongoose', () => ({ InjectModel: () => () => undefined }));
jest.mock('./schemas/user.schema', () => ({ User: class User {} }));

import { BadRequestException, ConflictException } from '@nestjs/common';
import { Types } from 'mongoose';
import { passwordMatches } from '../common/auth/password';
import { AdminUsersService } from './admin-users.service';

function setup(role: string, emailTaken = false) {
  const id = new Types.ObjectId();
  const model = {
    findById: jest.fn(() => ({
      lean: () => Promise.resolve({ _id: id, role, email: 'old@shop.vn' }),
    })),
    exists: jest.fn(() => Promise.resolve(emailTaken ? { _id: 'x' } : null)),
    findByIdAndUpdate: jest.fn(() => ({ lean: () => Promise.resolve({}) })),
    updateOne: jest.fn(() => Promise.resolve({ modifiedCount: 1 })),
  };
  return { service: new AdminUsersService(model as never), model, id };
}

describe('AdminUsersService staff management', () => {
  it('sửa email nhân viên, chặn email đã có người dùng', async () => {
    const { service, model, id } = setup('staff');
    await service.updateStaff(id.toString(), {
      name: ' Hà ',
      email: 'New@Shop.vn',
    });
    expect(model.findByIdAndUpdate).toHaveBeenCalledWith(
      id.toString(),
      { $set: { name: 'Hà', email: 'new@shop.vn', emailVerified: true } },
      expect.anything(),
    );
    const taken = setup('staff', true);
    await expect(
      taken.service.updateStaff(taken.id.toString(), { email: 'dup@shop.vn' }),
    ).rejects.toBeInstanceOf(ConflictException);
  });

  it('đặt lại mật khẩu: tạo mật khẩu tạm và mở khoá đăng nhập', async () => {
    const { service, model, id } = setup('staff');
    const result = await service.resetStaffPassword(id.toString(), {});
    expect(result.temporaryPassword).toHaveLength(12);
    const update = (model.updateOne.mock.calls[0] as unknown[])[1] as {
      $set: { passwordHash: string };
      $unset: object;
    };
    await expect(
      passwordMatches(result.temporaryPassword!, update.$set.passwordHash),
    ).resolves.toBe(true);
    expect(update.$unset).toEqual({ loginLockedUntil: 1 });
  });

  it('không đặt lại mật khẩu cho tài khoản không phải nhân viên', async () => {
    const { service, id } = setup('admin');
    await expect(
      service.resetStaffPassword(id.toString(), { password: '12345678' }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });
});
