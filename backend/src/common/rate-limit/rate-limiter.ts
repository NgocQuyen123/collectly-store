import { HttpException, HttpStatus } from '@nestjs/common';

/**
 * Giới hạn số lần gọi theo key trong một cửa sổ thời gian cố định.
 * Trạng thái lưu trong bộ nhớ: chỉ đúng khi backend chạy một instance.
 */
export class FixedWindowRateLimiter {
  private readonly buckets = new Map<
    string,
    { startedAt: number; count: number }
  >();

  constructor(
    private readonly options: {
      limit: number;
      windowMs: number;
      message: string;
      maxKeys?: number;
    },
  ) {}

  /** Ghi nhận một lần gọi; ném 429 khi vượt giới hạn. */
  consume(key: string) {
    const { limit, windowMs, message, maxKeys = 10_000 } = this.options;
    const now = Date.now();
    const bucket = this.buckets.get(key);

    if (!bucket || now - bucket.startedAt >= windowMs) {
      this.buckets.set(key, { startedAt: now, count: 1 });
      if (this.buckets.size > maxKeys) this.evictExpired(now);
      return;
    }
    if (bucket.count >= limit) {
      throw new HttpException(message, HttpStatus.TOO_MANY_REQUESTS);
    }
    bucket.count += 1;
  }

  private evictExpired(now: number) {
    for (const [key, entry] of this.buckets) {
      if (now - entry.startedAt >= this.options.windowMs) {
        this.buckets.delete(key);
      }
    }
  }
}
