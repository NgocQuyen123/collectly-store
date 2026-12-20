import { Injectable, Logger } from '@nestjs/common';
import { ChatService } from '../chat/chat.service';
import type { StaffPermission } from '../common/auth/permissions';
import { InventoryService } from '../inventory/inventory.service';
import { AdminOrdersService } from '../orders/admin-orders.service';
import { CodReconciliationService } from '../orders/cod-reconciliation.service';
import { PaymentTransactionsService } from '../payments/payment-transactions.service';
import { RefundsService } from '../refunds/refunds.service';
import { ReturnsService } from '../returns/returns.service';
import { ReviewsService } from '../reviews/reviews.service';
import { UsersService } from '../users/users.service';

export const NAV_BADGE_KEYS = [
  'orders',
  'returns',
  'inventory',
  'chat',
  'reviews',
  'transactions',
  'refunds',
  'cod',
] as const;

export type NavBadgeKey = (typeof NAV_BADGE_KEYS)[number];
export type NavBadges = Record<NavBadgeKey, number>;

/**
 * Huy hiệu số ở menu quản trị: mỗi mục là một hàng đợi việc cần xử lý.
 * Chỉ đếm những mục mà tài khoản có quyền (cùng quyền với màn hình tương ứng), mục khác trả 0.
 */
@Injectable()
export class NavBadgesService {
  private readonly logger = new Logger(NavBadgesService.name);

  constructor(
    private readonly users: UsersService,
    private readonly orders: AdminOrdersService,
    private readonly returns: ReturnsService,
    private readonly inventory: InventoryService,
    private readonly chat: ChatService,
    private readonly reviews: ReviewsService,
    private readonly transactions: PaymentTransactionsService,
    private readonly refunds: RefundsService,
    private readonly cod: CodReconciliationService,
  ) {}

  async forUser(userId: string): Promise<NavBadges> {
    const account = await this.users.findAccessById(userId);
    const granted = new Set<string>(account?.permissions ?? []);
    const can = (permission: StaffPermission) =>
      account?.role === 'admin' ||
      (account?.role === 'staff' && granted.has(permission));

    const sources: Record<
      NavBadgeKey,
      { permission: StaffPermission; count: () => Promise<number> }
    > = {
      orders: {
        permission: 'orders',
        count: async () => (await this.orders.countActionable()).count,
      },
      returns: {
        permission: 'returns',
        count: () => this.returns.countPending(),
      },
      inventory: {
        permission: 'inventory',
        count: () => this.inventory.countLowStock(),
      },
      chat: {
        permission: 'chat',
        count: async () => (await this.chat.countUnreadForStaff()).count,
      },
      reviews: {
        permission: 'reviews',
        count: () => this.reviews.countUnreplied(),
      },
      transactions: {
        permission: 'payments',
        count: () => this.transactions.countUnmatched(),
      },
      refunds: {
        permission: 'payments',
        count: () => this.refunds.countPending(),
      },
      cod: { permission: 'payments', count: () => this.cod.countPending() },
    };

    const entries = await Promise.all(
      NAV_BADGE_KEYS.map(async (key): Promise<[NavBadgeKey, number]> => {
        const source = sources[key];
        if (!can(source.permission)) return [key, 0];
        // Một mục lỗi không được làm mất huy hiệu của các mục còn lại.
        return [
          key,
          await source.count().catch((error: unknown) => {
            this.logger.warn(
              `Không đếm được huy hiệu "${key}": ${error instanceof Error ? error.message : String(error)}`,
            );
            return 0;
          }),
        ];
      }),
    );
    return Object.fromEntries(entries) as NavBadges;
  }
}
