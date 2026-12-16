/** Chuẩn hoá page/limit từ query string. */
export function parsePagination(
  page?: string | number,
  limit?: string | number,
  maxLimit = 50,
  defaultLimit = 20,
) {
  const pageNumber = Math.max(1, Number.parseInt(String(page ?? '1'), 10) || 1);
  const limitNumber = Math.min(
    maxLimit,
    Math.max(
      1,
      Number.parseInt(String(limit ?? defaultLimit), 10) || defaultLimit,
    ),
  );
  return {
    page: pageNumber,
    limit: limitNumber,
    skip: (pageNumber - 1) * limitNumber,
  };
}

/** Escape chuỗi người dùng nhập trước khi đưa vào RegExp. */
export function escapeRegex(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/** Đọc ngày từ query; trả undefined nếu không hợp lệ. */
export function parseDate(value?: string) {
  if (!value) return undefined;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? undefined : date;
}
