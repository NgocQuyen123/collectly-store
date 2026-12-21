jest.mock('../inventory/inventory.service', () => ({
  InventoryService: class {},
}));
jest.mock('./order-pricing.service', () => ({
  OrderPricingService: class {},
}));

import { ConflictException } from '@nestjs/common';
import { Types } from 'mongoose';
import { OrderEditPlannerService } from './order-edit-planner.service';
import type { Order } from './schemas/order.schema';

const productId = new Types.ObjectId();
const baseOrder = {
  _id: new Types.ObjectId(),
  userId: new Types.ObjectId(),
  code: 'DH1',
  status: 'pending',
  paymentMethod: 'cod',
  paymentStatus: 'pending',
  deliveryMethod: 'shipping',
  items: [
    {
      productId,
      sku: 'A',
      name: 'Tai nghe',
      price: 500_000,
      quantity: 2,
      weight: 300,
    },
  ],
  shippingAddress: {
    receiver: 'Lan',
    phone: '0901',
    detail: '1 Lê Lợi',
    provinceId: 1,
    districtId: 5,
    wardId: 10,
  },
  subtotal: 1_000_000,
  discount: 0,
  shippingFee: 30_000,
  shippingFeeOriginal: 30_000,
  totalPrice: 1_030_000,
  codAmount: 1_030_000,
  receivedAmount: 0,
  stockReserved: true,
} as unknown as Order & { _id: Types.ObjectId };

function setup(fee = 50_000) {
  const pricing = {
    defaultWeight: jest.fn(() => Promise.resolve(500)),
    buildItems: jest.fn(() =>
      Promise.resolve({
        orderItems: [
          {
            productId: new Types.ObjectId(),
            sku: 'B',
            name: 'Ốp lưng',
            price: 100_000,
            quantity: 1,
            weight: 100,
          },
        ],
        stockLines: [
          { productId: 'p2', sku: 'B', quantity: 1, name: 'Ốp lưng' },
        ],
      }),
    ),
    shippingFor: jest.fn(() =>
      Promise.resolve({
        shipping: {
          fee,
          source: 'viettelpost',
          resolvedIds: { districtId: 7 },
        },
        shippingFeeOriginal: fee,
        shippingDiscount: 0,
        shippingFee: fee,
        shippingRule: null,
      }),
    ),
  };
  const inventory = {
    costsFor: jest.fn(() => Promise.resolve(new Map([['B', 60_000]]))),
  };
  return {
    planner: new OrderEditPlannerService(pricing as never, inventory as never),
    pricing,
  };
}

const newWard = {
  receiver: 'Lan',
  phone: '0901',
  detail: '9 Hai Bà Trưng',
  provinceId: 1,
  wardId: 20,
};

describe('OrderEditPlannerService.plan', () => {
  it('khách đổi phường, đơn COD chưa trả: tính lại phí ship, tổng và tiền thu hộ', async () => {
    const { planner } = setup(50_000);
    const plan = await planner.plan(
      baseOrder,
      { shippingAddress: newWard },
      'customer',
    );
    expect(plan.total).toBe(1_050_000);
    expect(plan.set).toMatchObject({
      shippingFee: 50_000,
      totalPrice: 1_050_000,
      codAmount: 1_050_000,
      shippingAddress: { wardId: 20, districtId: 7 },
    });
    expect(plan.changes).toEqual(['địa chỉ nhận hàng', 'phí vận chuyển']);
    expect(plan.refund).toBe(0);
  });

  it('khách đã chuyển khoản mà địa chỉ mới phí cao hơn → yêu cầu liên hệ cửa hàng', async () => {
    const { planner } = setup(50_000);
    const paid = {
      ...baseOrder,
      paymentMethod: 'bank',
      paymentStatus: 'paid',
      receivedAmount: 1_030_000,
    } as typeof baseOrder;
    await expect(
      planner.plan(paid, { shippingAddress: newWard }, 'customer'),
    ).rejects.toBeInstanceOf(ConflictException);
  });

  it('khách chỉ đổi số nhà: không tính lại phí, giữ mã quận cũ', async () => {
    const { planner, pricing } = setup();
    const plan = await planner.plan(
      baseOrder,
      { shippingAddress: { ...newWard, wardId: 10 } },
      'customer',
    );
    expect(pricing.shippingFor).not.toHaveBeenCalled();
    expect(plan.set.shippingAddress).toMatchObject({ districtId: 5 });
    expect(plan.total).toBe(1_030_000);
  });

  it('nhân viên bớt hàng của đơn đã trả + ghi đè phí ship → hoàn phần chênh lệch', async () => {
    const { planner } = setup(30_000);
    const paid = {
      ...baseOrder,
      paymentMethod: 'bank',
      paymentStatus: 'paid',
      receivedAmount: 1_030_000,
    } as typeof baseOrder;
    const plan = await planner.plan(
      paid,
      {
        items: [
          { productId: productId.toString(), sku: 'A', quantity: 1 },
          { productId: new Types.ObjectId().toString(), sku: 'B', quantity: 1 },
        ],
        shippingFee: 0,
      },
      'admin',
    );
    expect(plan.subtotal).toBe(600_000);
    expect(plan.total).toBe(600_000);
    expect(plan.refund).toBe(430_000);
    expect(plan.release).toEqual([
      {
        productId: productId.toString(),
        sku: 'A',
        quantity: 1,
        name: 'Tai nghe',
      },
    ]);
    expect(plan.reserve).toEqual([
      { productId: 'p2', sku: 'B', quantity: 1, name: 'Ốp lưng' },
    ]);
    expect(plan.items[1]).toMatchObject({ sku: 'B', costPrice: 60_000 });
  });

  it('đơn chờ lấy hàng có vận đơn mà đổi địa chỉ → phải huỷ vận đơn', async () => {
    const { planner } = setup(30_000);
    const waiting = {
      ...baseOrder,
      status: 'awaiting_pickup',
      shipment: { trackingCode: 'VTP1', events: [] },
    } as typeof baseOrder;
    const plan = await planner.plan(
      waiting,
      { shippingAddress: { ...newWard, wardId: 10 } },
      'customer',
    );
    expect(plan.cancelWaybill).toBe(true);
  });

  it('đơn đang giao không sửa được', async () => {
    const { planner } = setup();
    await expect(
      planner.plan(
        { ...baseOrder, status: 'shipping' },
        { note: 'x' },
        'customer',
      ),
    ).rejects.toBeInstanceOf(ConflictException);
  });
});
