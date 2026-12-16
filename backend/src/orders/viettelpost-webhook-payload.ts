/** Đọc payload webhook hành trình ViettelPost (UC29) — hàm thuần, có spec. */

export type ViettelPostWebhookPayload = {
  DATA?: {
    ORDER_NUMBER?: string;
    ORDER_REFERENCE?: string;
    ORDER_STATUSDATE?: string;
    ORDER_STATUS?: number | string;
    STATUS_NAME?: string;
    NOTE?: string;
    LOCALION_CURRENTLY?: string;
    MONEY_COLLECTION?: number;
  };
  TOKEN?: string;
};

export type TrackingEvent = {
  trackingCode: string;
  orderReference?: string;
  statusCode: number;
  statusName?: string;
  note?: string;
  at: Date;
};

/** "dd/MM/yyyy HH:mm:ss" theo giờ Việt Nam (UTC+7). */
export function parseViettelPostDate(
  value: string | undefined,
  fallback: Date,
) {
  const match = value
    ?.trim()
    .match(
      /^(\d{1,2})\/(\d{1,2})\/(\d{4})(?:\s+(\d{1,2}):(\d{2})(?::(\d{2}))?)?$/,
    );
  if (!match) return fallback;
  const [, day, month, year, hour = '0', minute = '0', second = '0'] = match;
  const utc = Date.UTC(
    Number(year),
    Number(month) - 1,
    Number(day),
    Number(hour) - 7,
    Number(minute),
    Number(second),
  );
  return Number.isNaN(utc) ? fallback : new Date(utc);
}

export function toTrackingEvent(
  payload: ViettelPostWebhookPayload,
  now: Date,
): TrackingEvent | null {
  const data = payload?.DATA;
  const trackingCode =
    typeof data?.ORDER_NUMBER === 'string' ? data.ORDER_NUMBER.trim() : '';
  const statusCode = Number(data?.ORDER_STATUS);
  if (!trackingCode || !Number.isInteger(statusCode)) return null;
  const note = [data?.NOTE, data?.LOCALION_CURRENTLY]
    .filter((part) => typeof part === 'string' && part.trim())
    .join(' — ');
  return {
    trackingCode,
    orderReference:
      typeof data?.ORDER_REFERENCE === 'string'
        ? data.ORDER_REFERENCE.trim()
        : undefined,
    statusCode,
    statusName:
      typeof data?.STATUS_NAME === 'string'
        ? data.STATUS_NAME.trim()
        : undefined,
    note: note || undefined,
    at: parseViettelPostDate(data?.ORDER_STATUSDATE, now),
  };
}
