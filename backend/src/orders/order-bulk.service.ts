import { Injectable } from '@nestjs/common';
import { OrderDeletionService } from './order-deletion.service';
import { OrderFulfillmentService } from './order-fulfillment.service';

export type BulkOrderResult = {
  results: { id: string; ok: boolean; error?: string }[];
  succeeded: number;
};

/** Thao tác hàng loạt trên đơn (xác nhận, huỷ, xoá): đơn lỗi không chặn các đơn còn lại. */
@Injectable()
export class OrderBulkService {
  constructor(
    private readonly fulfillment: OrderFulfillmentService,
    private readonly deletion: OrderDeletionService,
  ) {}

  confirmMany(ids: string[], actorId: string) {
    return this.each(ids, (id) => this.fulfillment.confirm(id, actorId));
  }

  cancelMany(ids: string[], reason: string, actorId: string) {
    return this.each(ids, (id) =>
      this.fulfillment.cancel(id, { reason }, actorId),
    );
  }

  deleteMany(ids: string[]) {
    return this.each(ids, (id) => this.deletion.remove(id));
  }

  private async each(
    ids: string[],
    task: (id: string) => Promise<unknown>,
  ): Promise<BulkOrderResult> {
    const results: BulkOrderResult['results'] = [];
    for (const id of new Set(ids)) {
      try {
        await task(id);
        results.push({ id, ok: true });
      } catch (error) {
        results.push({
          id,
          ok: false,
          error: error instanceof Error ? error.message : 'Lỗi không xác định',
        });
      }
    }
    return { results, succeeded: results.filter((item) => item.ok).length };
  }
}
