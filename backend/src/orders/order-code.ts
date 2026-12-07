import { randomInt } from 'node:crypto';
import { isDuplicateKey } from '../common/mongo/mongo-errors';

const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
export const ORDER_CODE_SUFFIX_LENGTH = 8;
export const ORDER_CODE_ATTEMPTS = 5;

/** Mã đơn = tiền tố + 8 ký tự [A-Z0-9], dùng làm nội dung chuyển khoản. */
export function generateOrderCode(
  prefix: string,
  random: (max: number) => number = randomInt,
) {
  let suffix = '';
  for (let index = 0; index < ORDER_CODE_SUFFIX_LENGTH; index += 1)
    suffix += ALPHABET[random(ALPHABET.length)];
  return `${prefix}${suffix}`;
}

export function isOrderCode(code: string, prefix: string) {
  const escaped = prefix.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return new RegExp(`^${escaped}[A-Z0-9]{${ORDER_CODE_SUFFIX_LENGTH}}$`).test(
    code,
  );
}

/**
 * Ghi với mã ngẫu nhiên; trùng mã (E11000) thì sinh mã khác, tối đa `attempts` lần.
 * Trả `null` nếu vẫn trùng sau ngần ấy lần thử.
 */
export async function saveWithUniqueCode(
  generate: () => string,
  save: (code: string) => Promise<void>,
  attempts = ORDER_CODE_ATTEMPTS,
): Promise<string | null> {
  for (let attempt = 0; attempt < attempts; attempt += 1) {
    const code = generate();
    try {
      await save(code);
      return code;
    } catch (error) {
      if (!isDuplicateKey(error)) throw error;
    }
  }
  return null;
}
