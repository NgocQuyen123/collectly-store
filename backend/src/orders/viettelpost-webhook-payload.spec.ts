import {
  parseViettelPostDate,
  toTrackingEvent,
} from './viettelpost-webhook-payload';

describe('viettelpost-webhook-payload', () => {
  const now = new Date('2026-01-01T00:00:00Z');

  it('parses Vietnam local time', () => {
    expect(parseViettelPostDate('05/03/2026 14:30:00', now).toISOString()).toBe(
      '2026-03-05T07:30:00.000Z',
    );
    expect(parseViettelPostDate('bad', now)).toBe(now);
  });

  it('maps a webhook payload to an event', () => {
    const event = toTrackingEvent(
      {
        DATA: {
          ORDER_NUMBER: ' 123 ',
          ORDER_STATUS: '501',
          STATUS_NAME: 'Phát thành công',
          ORDER_STATUSDATE: '01/02/2026 08:00:00',
        },
      },
      now,
    );
    expect(event).toMatchObject({
      trackingCode: '123',
      statusCode: 501,
      statusName: 'Phát thành công',
    });
  });

  it('rejects payloads without tracking code or status', () => {
    expect(toTrackingEvent({ DATA: { ORDER_STATUS: 501 } }, now)).toBeNull();
    expect(toTrackingEvent({ DATA: { ORDER_NUMBER: '1' } }, now)).toBeNull();
  });
});
