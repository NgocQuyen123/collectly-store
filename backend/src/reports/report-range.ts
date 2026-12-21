/** Khoảng thời gian thống kê theo giờ Việt Nam (UTC+7) — hàm thuần, có spec. */

export const REPORT_RANGES = ['day', 'week', 'month', 'year'] as const;
export type ReportRange = (typeof REPORT_RANGES)[number];

const OFFSET_MS = 7 * 3_600_000;

/** Đầu kỳ hiện tại, đầu kỳ trước, và đơn vị gom nhóm biểu đồ. */
export function rangeOf(range: ReportRange, now: Date) {
  const local = new Date(now.getTime() + OFFSET_MS);
  const y = local.getUTCFullYear();
  const m = local.getUTCMonth();
  const d = local.getUTCDate();
  const toUtc = (year: number, month: number, day: number) =>
    new Date(Date.UTC(year, month, day) - OFFSET_MS);

  switch (range) {
    case 'day':
      return {
        from: toUtc(y, m, d),
        to: toUtc(y, m, d + 1),
        previousFrom: toUtc(y, m, d - 1),
        unit: 'hour' as const,
      };
    case 'week': {
      const weekday = (local.getUTCDay() + 6) % 7; // Thứ 2 = 0
      return {
        from: toUtc(y, m, d - weekday),
        to: toUtc(y, m, d - weekday + 7),
        previousFrom: toUtc(y, m, d - weekday - 7),
        unit: 'day' as const,
      };
    }
    case 'month':
      return {
        from: toUtc(y, m, 1),
        to: toUtc(y, m + 1, 1),
        previousFrom: toUtc(y, m - 1, 1),
        unit: 'day' as const,
      };
    case 'year':
      return {
        from: toUtc(y, 0, 1),
        to: toUtc(y + 1, 0, 1),
        previousFrom: toUtc(y - 1, 0, 1),
        unit: 'month' as const,
      };
  }
}

/** Phần trăm thay đổi so với kỳ trước (null khi kỳ trước = 0). */
export function percentChange(current: number, previous: number) {
  if (!previous) return null;
  return Math.round(((current - previous) / previous) * 1000) / 10;
}
