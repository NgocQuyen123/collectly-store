import { buildParcel } from './order-parcel';

describe('buildParcel', () => {
  const products = [
    { _id: 'a', weight: 200, length: 16, width: 8, height: 3 },
    { _id: 'b', weight: 1000, length: 30, width: 20, height: 5 },
  ];

  it('sums weight and stacks the boxes', () => {
    const parcel = buildParcel(
      [
        { productId: 'a', name: 'A', quantity: 2, weight: 500 },
        { productId: 'b', name: 'B', quantity: 1 },
      ],
      products,
      500,
    );
    expect(parcel).toMatchObject({
      weight: 1400,
      length: 30,
      width: 20,
      height: 11,
      missing: [],
    });
  });

  it('falls back to the order weight, then the default', () => {
    const parcel = buildParcel(
      [
        { productId: 'gone', name: 'C', quantity: 1, weight: 300 },
        { productId: 'gone', name: 'D', quantity: 1 },
      ],
      [],
      500,
    );
    expect(parcel.weight).toBe(800);
    expect(parcel.missing).toEqual(['C', 'D']);
  });
});
