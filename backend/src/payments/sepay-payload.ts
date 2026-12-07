import { createHmac, timingSafeEqual } from 'node:crypto';

/** Hàm thuần xử lý dữ liệu webhook SePay: không phụ thuộc Nest hay database. */

export type SepayPayload = {
  id: string | number;
  gateway?: string;
  transactionDate?: string;
  accountNumber?: string;
  code?: string | null;
  content?: string;
  transferType?: string;
  transferAmount?: number;
  referenceCode?: string;
  [key: string]: unknown;
};

/**
 * Kiểm chữ ký HMAC-SHA256 của webhook (`timestamp.rawBody`, lệch tối đa 5 phút).
 * Trả về lý do thất bại, hoặc `undefined` khi hợp lệ.
 */
export function getSepaySignatureFailure(
  secret: string | undefined,
  signature?: string,
  timestamp?: string,
  rawBody?: Buffer,
) {
  const timestampSeconds = Number(timestamp);
  const signatureHex = signature?.match(/^sha256=([0-9a-f]{64})$/i)?.[1];
  if (!secret) return 'SEPAY_WEBHOOK_SECRET is not configured.';
  if (!signature || !timestamp || !rawBody)
    return 'Signature headers or raw request body are missing.';
  if (!Number.isInteger(timestampSeconds))
    return 'X-SePay-Timestamp is not a Unix timestamp in seconds.';
  const timestampAgeSeconds = Math.abs(Date.now() / 1000 - timestampSeconds);
  if (timestampAgeSeconds > 300) {
    return `X-SePay-Timestamp is outside the allowed 5-minute window (${Math.round(timestampAgeSeconds)} seconds).`;
  }
  if (!signatureHex)
    return 'X-SePay-Signature does not use the expected sha256=<hex> format.';

  const expected = createHmac('sha256', secret)
    .update(timestamp)
    .update('.')
    .update(rawBody)
    .digest();
  const actual = Buffer.from(signatureHex, 'hex');
  if (actual.length !== expected.length || !timingSafeEqual(expected, actual)) {
    return 'HMAC does not match the configured secret and raw request body.';
  }
  return undefined;
}

/** Lấy mã đơn từ `code` hoặc nội dung chuyển khoản; trả `undefined` nếu sai định dạng. */
export function findSepayOrderCode(payload: SepayPayload, orderPrefix: string) {
  let candidate: string | undefined;
  const escapedPrefix = orderPrefix.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  if (payload.code === null) {
    candidate = payload.content?.match(
      new RegExp(`${escapedPrefix}[A-Z0-9]{8}`, 'i'),
    )?.[0];
  } else if (typeof payload.code === 'string') {
    candidate = payload.code;
  }
  if (!candidate) return undefined;
  return new RegExp(`^${escapedPrefix}[A-Z0-9]{8}$`, 'i').test(candidate)
    ? candidate.toUpperCase()
    : undefined;
}

/** Đổi `transactionDate` (giờ Việt Nam, "YYYY-MM-DD HH:mm:ss") sang Date UTC. */
export function parseSepayTransactionTime(value?: string) {
  const match = value?.match(
    /^(\d{4})-(\d{2})-(\d{2}) (\d{2}):(\d{2}):(\d{2})$/,
  );
  if (!match) return undefined;

  const [, yearText, monthText, dayText, hourText, minuteText, secondText] =
    match;
  const parts = [
    yearText,
    monthText,
    dayText,
    hourText,
    minuteText,
    secondText,
  ].map(Number);
  const [year, month, day, hour, minute, second] = parts;
  const localTimeAsUtc = new Date(
    Date.UTC(year, month - 1, day, hour, minute, second),
  );
  if (
    localTimeAsUtc.getUTCFullYear() !== year ||
    localTimeAsUtc.getUTCMonth() !== month - 1 ||
    localTimeAsUtc.getUTCDate() !== day ||
    localTimeAsUtc.getUTCHours() !== hour ||
    localTimeAsUtc.getUTCMinutes() !== minute ||
    localTimeAsUtc.getUTCSeconds() !== second
  ) {
    return undefined;
  }

  // SePay transactionDate is Vietnam local time (UTC+7), without an offset.
  return new Date(localTimeAsUtc.getTime() - 7 * 60 * 60 * 1000);
}
