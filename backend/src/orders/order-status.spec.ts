import {
  canTransition,
  CUSTOMER_CANCELLABLE,
  forwardSteps,
  isOrderStatus,
  sourcesOf,
} from './order-status';

describe('order-status', () => {
  it('forwardSteps liệt kê các bước đi tắt tới trạng thái sau', () => {
    expect(forwardSteps('pending', 'delivered')).toEqual([
      'confirmed',
      'awaiting_pickup',
      'shipping',
      'delivered',
    ]);
    expect(forwardSteps('shipping', 'delivered')).toEqual(['delivered']);
    expect(forwardSteps('shipping', 'confirmed')).toBeNull();
    expect(forwardSteps('delivered', 'delivered')).toBeNull();
    expect(forwardSteps('awaiting_payment', 'delivered')).toBeNull();
    expect(forwardSteps('pending', 'cancelled')).toBeNull();
  });

  it('allows the normal fulfilment path', () => {
    expect(canTransition('awaiting_payment', 'pending')).toBe(true);
    expect(canTransition('pending', 'confirmed')).toBe(true);
    expect(canTransition('confirmed', 'awaiting_pickup')).toBe(true);
    expect(canTransition('awaiting_pickup', 'shipping')).toBe(true);
    expect(canTransition('shipping', 'delivered')).toBe(true);
  });

  it('rejects skipping or reversing steps', () => {
    expect(canTransition('pending', 'shipping')).toBe(false);
    expect(canTransition('delivered', 'cancelled')).toBe(false);
    expect(canTransition('shipping', 'cancelled')).toBe(false);
    expect(canTransition('cancelled', 'pending')).toBe(false);
  });

  it('lists sources for atomic updates', () => {
    expect(sourcesOf('cancelled')).toEqual([
      'awaiting_payment',
      'pending',
      'confirmed',
      'awaiting_pickup',
    ]);
    expect(sourcesOf('returned')).toEqual(['returning']);
  });

  it('lets customers cancel only before handover', () => {
    expect(CUSTOMER_CANCELLABLE).not.toContain('awaiting_pickup');
    expect(isOrderStatus('shipping')).toBe(true);
    expect(isOrderStatus('lost')).toBe(false);
  });
});
