/** Che email khi báo "đã gửi mã tới…": quyen@gmail.com → q***n@gmail.com. */
export function maskEmail(email: string) {
  const [local, domain] = email.split('@');
  if (!domain) return email;
  if (local.length <= 2) return `${local[0] ?? ''}***@${domain}`;
  return `${local[0]}***${local[local.length - 1]}@${domain}`;
}

/** Tài khoản quản trị (admin, nhân viên) — đối tượng của xác thực 2 lớp. */
export function isStaffRole(role?: string) {
  return role === 'admin' || role === 'staff';
}

/** Số giây còn phải chờ trước khi được gửi lại mã (0 = gửi được). */
export function resendWaitSeconds(sentAt: Date, now: Date, cooldownMs: number) {
  return Math.max(
    0,
    Math.ceil((sentAt.getTime() + cooldownMs - now.getTime()) / 1000),
  );
}
