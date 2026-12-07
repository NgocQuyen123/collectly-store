import { createHmac } from 'node:crypto';
import {
  findSepayOrderCode,
  getSepaySignatureFailure,
  parseSepayTransactionTime,
  SepayPayload,
} from './sepay-payload';

describe('sepay-payload', () => {
  describe('getSepaySignatureFailure', () => {
    const secret = 'unit-secret';
    const rawBody = Buffer.from('{"id":1}');
    const sign = (timestamp: string, key = secret) =>
      `sha256=${createHmac('sha256', key).update(`${timestamp}.`).update(rawBody).digest('hex')}`;
    const now = () => String(Math.floor(Date.now() / 1000));

    it('accepts a valid signature within the time window', () => {
      const timestamp = now();
      expect(
        getSepaySignatureFailure(secret, sign(timestamp), timestamp, rawBody),
      ).toBeUndefined();
    });

    it('rejects when the secret is not configured', () => {
      const timestamp = now();
      expect(
        getSepaySignatureFailure(
          undefined,
          sign(timestamp),
          timestamp,
          rawBody,
        ),
      ).toContain('not configured');
    });

    it('rejects a signature made with another secret', () => {
      const timestamp = now();
      expect(
        getSepaySignatureFailure(
          secret,
          sign(timestamp, 'other-secret'),
          timestamp,
          rawBody,
        ),
      ).toContain('HMAC does not match');
    });

    it('rejects timestamps outside the 5-minute window', () => {
      const timestamp = String(Math.floor(Date.now() / 1000) - 301);
      expect(
        getSepaySignatureFailure(secret, sign(timestamp), timestamp, rawBody),
      ).toContain('5-minute window');
    });
  });

  describe('findSepayOrderCode', () => {
    const payload = (fields: Partial<SepayPayload>) =>
      ({ id: 1, ...fields }) as SepayPayload;

    it('uses the code field when present', () => {
      expect(findSepayOrderCode(payload({ code: 'dhabc12345' }), 'DH')).toBe(
        'DHABC12345',
      );
    });

    it('extracts the code from transfer content when code is null', () => {
      expect(
        findSepayOrderCode(
          payload({ code: null, content: 'CK thanh toan DHABC12345 cam on' }),
          'DH',
        ),
      ).toBe('DHABC12345');
    });

    it('rejects codes with the wrong format', () => {
      expect(
        findSepayOrderCode(payload({ code: 'DH123' }), 'DH'),
      ).toBeUndefined();
    });
  });

  describe('parseSepayTransactionTime', () => {
    it('converts Vietnam local time to UTC', () => {
      expect(parseSepayTransactionTime('2026-12-07 14:30:00')).toEqual(
        new Date('2026-12-07T07:30:00.000Z'),
      );
    });

    it.each([undefined, '2026-12-07T14:30:00', '2026-02-30 10:00:00'])(
      'returns undefined for invalid input %p',
      (value) => {
        expect(parseSepayTransactionTime(value)).toBeUndefined();
      },
    );
  });
});
