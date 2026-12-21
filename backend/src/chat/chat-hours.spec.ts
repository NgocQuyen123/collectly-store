import { isWithinSupportHours, shouldAutoReply } from './chat-hours';

describe('chat-hours', () => {
  it('uses Vietnam time', () => {
    expect(isWithinSupportHours(new Date('2026-01-01T02:00:00Z'), 8, 21)).toBe(
      true,
    ); // 09:00
    expect(isWithinSupportHours(new Date('2026-01-01T14:30:00Z'), 8, 21)).toBe(
      false,
    ); // 21:30
    expect(isWithinSupportHours(new Date('2026-01-01T00:30:00Z'), 8, 21)).toBe(
      false,
    ); // 07:30
  });

  it('supports overnight windows', () => {
    expect(isWithinSupportHours(new Date('2026-01-01T16:00:00Z'), 22, 6)).toBe(
      true,
    ); // 23:00
  });

  it('limits auto replies', () => {
    const now = new Date('2026-01-01T00:00:00Z');
    expect(shouldAutoReply(undefined, now)).toBe(true);
    expect(shouldAutoReply(new Date(now.getTime() - 10 * 60_000), now)).toBe(
      false,
    );
    expect(shouldAutoReply(new Date(now.getTime() - 31 * 60_000), now)).toBe(
      true,
    );
  });
});
