jest.mock('../chat/chat.service', () => ({ ChatService: class {} }));
jest.mock('../inventory/inventory.service', () => ({
  InventoryService: class {},
}));
jest.mock('../orders/admin-orders.service', () => ({
  AdminOrdersService: class {},
}));
jest.mock('../orders/cod-reconciliation.service', () => ({
  CodReconciliationService: class {},
}));
jest.mock('../payments/payment-transactions.service', () => ({
  PaymentTransactionsService: class {},
}));
jest.mock('../refunds/refunds.service', () => ({ RefundsService: class {} }));
jest.mock('../returns/returns.service', () => ({ ReturnsService: class {} }));
jest.mock('../reviews/reviews.service', () => ({ ReviewsService: class {} }));
jest.mock('../users/users.service', () => ({ UsersService: class {} }));

import { ChatService } from '../chat/chat.service';
import { InventoryService } from '../inventory/inventory.service';
import { AdminOrdersService } from '../orders/admin-orders.service';
import { CodReconciliationService } from '../orders/cod-reconciliation.service';
import { PaymentTransactionsService } from '../payments/payment-transactions.service';
import { RefundsService } from '../refunds/refunds.service';
import { ReturnsService } from '../returns/returns.service';
import { ReviewsService } from '../reviews/reviews.service';
import { UsersService } from '../users/users.service';
import { NavBadgesService } from './nav-badges.service';

function setup(
  account: { role: string; permissions?: string[] } | null,
  overrides: { returns?: jest.Mock } = {},
) {
  const mocks = {
    users: { findAccessById: jest.fn().mockResolvedValue(account) },
    orders: { countActionable: jest.fn().mockResolvedValue({ count: 13 }) },
    returns: overrides.returns ?? jest.fn().mockResolvedValue(2),
    inventory: { countLowStock: jest.fn().mockResolvedValue(4) },
    chat: { countUnreadForStaff: jest.fn().mockResolvedValue({ count: 1 }) },
    reviews: { countUnreplied: jest.fn().mockResolvedValue(5) },
    transactions: { countUnmatched: jest.fn().mockResolvedValue(3) },
    refunds: { countPending: jest.fn().mockResolvedValue(6) },
    cod: { countPending: jest.fn().mockResolvedValue(7) },
  };
  const service = new NavBadgesService(
    mocks.users as unknown as UsersService,
    mocks.orders as unknown as AdminOrdersService,
    { countPending: mocks.returns } as unknown as ReturnsService,
    mocks.inventory as unknown as InventoryService,
    mocks.chat as unknown as ChatService,
    mocks.reviews as unknown as ReviewsService,
    mocks.transactions as unknown as PaymentTransactionsService,
    mocks.refunds as unknown as RefundsService,
    mocks.cod as unknown as CodReconciliationService,
  );
  return { service, mocks };
}

describe('NavBadgesService', () => {
  it('admin thấy đủ mọi huy hiệu', async () => {
    const { service } = setup({ role: 'admin' });

    await expect(service.forUser('u1')).resolves.toEqual({
      orders: 13,
      returns: 2,
      inventory: 4,
      chat: 1,
      reviews: 5,
      transactions: 3,
      refunds: 6,
      cod: 7,
    });
  });

  it('nhân viên chỉ được đếm mục thuộc quyền của mình và không truy vấn mục khác', async () => {
    const { service, mocks } = setup({
      role: 'staff',
      permissions: ['returns', 'payments'],
    });

    await expect(service.forUser('u1')).resolves.toEqual({
      orders: 0,
      returns: 2,
      inventory: 0,
      chat: 0,
      reviews: 0,
      transactions: 3,
      refunds: 6,
      cod: 7,
    });
    expect(mocks.orders.countActionable).not.toHaveBeenCalled();
    expect(mocks.chat.countUnreadForStaff).not.toHaveBeenCalled();
    expect(mocks.reviews.countUnreplied).not.toHaveBeenCalled();
  });

  it('tài khoản không còn tồn tại thì mọi huy hiệu bằng 0', async () => {
    const { service, mocks } = setup(null);

    const result = await service.forUser('u1');

    expect(Object.values(result).every((count) => count === 0)).toBe(true);
    expect(mocks.refunds.countPending).not.toHaveBeenCalled();
  });

  it('một mục đếm lỗi thì chỉ mục đó về 0, các mục khác vẫn giữ số', async () => {
    const { service } = setup(
      { role: 'admin' },
      { returns: jest.fn().mockRejectedValue(new Error('db down')) },
    );

    const result = await service.forUser('u1');

    expect(result.returns).toBe(0);
    expect(result.orders).toBe(13);
    expect(result.refunds).toBe(6);
  });
});
