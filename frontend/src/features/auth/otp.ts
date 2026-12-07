export const OTP_LENGTH = 6;

export const isCompleteOtp = (code: string) => new RegExp(`^\\d{${OTP_LENGTH}}$`).test(code);

/**
 * Ghi các chữ số `value` vào mã OTP bắt đầu từ ô `index` (hỗ trợ dán / tự điền nhiều số).
 * Trả về mã mới và ô cần focus tiếp theo (null nếu vừa xoá).
 */
export function fillOtp(code: string, index: number, value: string) {
  const digits = value.replace(/\D/g, "").slice(0, OTP_LENGTH - index);
  const next = code.split("");

  if (digits.length === 0) {
    next[index] = "";
  } else {
    for (let offset = 0; offset < digits.length; offset += 1) next[index + offset] = digits[offset];
  }

  return {
    code: Array.from({ length: OTP_LENGTH }, (_, position) => next[position] ?? "").join(""),
    focusIndex: digits.length > 0 ? Math.min(index + digits.length, OTP_LENGTH - 1) : null,
  };
}
