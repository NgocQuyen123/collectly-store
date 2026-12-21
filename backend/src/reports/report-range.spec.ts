import { percentChange, rangeOf } from './report-range';

describe('report-range', () => {
  // 2026-03-04 23:30 giờ VN (thứ Tư).
  const now = new Date('2026-03-04T16:30:00Z');

  it('computes the Vietnam day', () => {
    const range = rangeOf('day', now);
    expect(range.from.toISOString()).toBe('2026-03-03T17:00:00.000Z');
    expect(range.to.toISOString()).toBe('2026-03-04T17:00:00.000Z');
    expect(range.unit).toBe('hour');
  });

  it('starts weeks on Monday', () => {
    expect(rangeOf('week', now).from.toISOString()).toBe(
      '2026-03-01T17:00:00.000Z',
    );
  });

  it('computes month and previous month', () => {
    const range = rangeOf('month', now);
    expect(range.from.toISOString()).toBe('2026-02-28T17:00:00.000Z');
    expect(range.previousFrom.toISOString()).toBe('2026-01-31T17:00:00.000Z');
  });

  it('computes percent change', () => {
    expect(percentChange(150, 100)).toBe(50);
    expect(percentChange(10, 0)).toBeNull();
  });
});
