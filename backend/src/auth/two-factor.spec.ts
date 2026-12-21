import { isStaffRole, maskEmail, resendWaitSeconds } from './two-factor';

describe('maskEmail', () => {
  it('chỉ giữ ký tự đầu, cuối của phần tên', () => {
    expect(maskEmail('quyen@gmail.com')).toBe('q***n@gmail.com');
    expect(maskEmail('ab@shop.vn')).toBe('a***@shop.vn');
  });
});

describe('isStaffRole', () => {
  it('admin và nhân viên cần 2 lớp, khách thì không', () => {
    expect(isStaffRole('admin')).toBe(true);
    expect(isStaffRole('staff')).toBe(true);
    expect(isStaffRole('customer')).toBe(false);
  });
});

describe('resendWaitSeconds', () => {
  it('tính số giây còn phải chờ', () => {
    const sentAt = new Date('2026-12-19T10:00:00Z');
    expect(
      resendWaitSeconds(sentAt, new Date('2026-12-19T10:00:20Z'), 60_000),
    ).toBe(40);
    expect(
      resendWaitSeconds(sentAt, new Date('2026-12-19T10:01:05Z'), 60_000),
    ).toBe(0);
  });
});
