import type { NextFunction, Request, Response } from 'express';

/**
 * Chống NoSQL injection: bỏ mọi khoá bắt đầu bằng `$` hoặc chứa `.` trong body JSON
 * (thay cho express-mongo-sanitize, không thêm thư viện).
 */
export function stripMongoOperators(value: unknown, depth = 0): unknown {
  if (depth > 20 || value === null || typeof value !== 'object') return value;
  if (Array.isArray(value)) {
    return value.map((item) => stripMongoOperators(item, depth + 1));
  }
  const record = value as Record<string, unknown>;
  for (const key of Object.keys(record)) {
    if (key.startsWith('$') || key.includes('.')) {
      delete record[key];
    } else {
      record[key] = stripMongoOperators(record[key], depth + 1);
    }
  }
  return record;
}

export function sanitizeRequestBody(
  request: Request,
  _response: Response,
  next: NextFunction,
) {
  if (request.body && typeof request.body === 'object') {
    stripMongoOperators(request.body);
  }
  next();
}
