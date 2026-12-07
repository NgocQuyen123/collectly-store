import {
  generateOrderCode,
  isOrderCode,
  saveWithUniqueCode,
} from './order-code';

describe('order-code', () => {
  it('generates prefix + 8 uppercase alphanumerics', () => {
    const code = generateOrderCode('DH', () => 0);
    expect(code).toBe('DHAAAAAAAA');
    expect(isOrderCode(generateOrderCode('DH'), 'DH')).toBe(true);
  });

  it('validates codes against the configured prefix', () => {
    expect(isOrderCode('DHABC12345', 'DH')).toBe(true);
    expect(isOrderCode('XXABC12345', 'DH')).toBe(false);
    expect(isOrderCode('DHabc12345', 'DH')).toBe(false);
    expect(isOrderCode('DHABC1234', 'DH')).toBe(false);
  });

  it('retries on duplicate key and returns the saved code', async () => {
    const codes = ['A', 'B', 'C'];
    const save = jest
      .fn<Promise<void>, [string]>()
      .mockRejectedValueOnce({ code: 11000 })
      .mockResolvedValueOnce(undefined);

    await expect(saveWithUniqueCode(() => codes.shift()!, save)).resolves.toBe(
      'B',
    );
    expect(save).toHaveBeenCalledTimes(2);
  });

  it('returns null after exhausting attempts and rethrows other errors', async () => {
    const duplicate = jest.fn().mockRejectedValue({ code: 11000 });
    await expect(saveWithUniqueCode(() => 'X', duplicate, 3)).resolves.toBe(
      null,
    );
    expect(duplicate).toHaveBeenCalledTimes(3);

    const failure = new Error('boom');
    await expect(
      saveWithUniqueCode(() => 'X', jest.fn().mockRejectedValue(failure)),
    ).rejects.toBe(failure);
  });
});
