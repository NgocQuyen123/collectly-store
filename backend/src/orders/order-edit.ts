import { ConflictException } from '@nestjs/common';
import type { InventoryLine } from '../inventory/inventory.service';
import type { OrderItem, OrderShippingAddress } from './schemas/order.schema';

export type ItemRequest = { productId: string; sku: string; quantity: number };

const itemKey = (productId: unknown, sku: string) =>
  `${String(productId)}:${sku}`;

/**
 * So dòng hàng hiện tại với danh sách mới:
 * SKU đã có giữ nguyên giá lúc đặt (chỉ đổi số lượng); SKU mới trả về `added` để tính theo giá hiện tại.
 * `reserve` / `release` = phần chênh lệch cần trừ thêm / hoàn lại kho.
 */
export function diffOrderItems(current: OrderItem[], requested: ItemRequest[]) {
  const wanted = new Map<string, ItemRequest>();
  for (const item of requested) {
    const key = itemKey(item.productId, item.sku);
    const previous = wanted.get(key);
    wanted.set(
      key,
      previous
        ? { ...previous, quantity: previous.quantity + item.quantity }
        : { ...item },
    );
  }
  const kept: OrderItem[] = [];
  const reserve: InventoryLine[] = [];
  const release: InventoryLine[] = [];
  const currentKeys = new Set<string>();
  for (const item of current) {
    const key = itemKey(item.productId, item.sku);
    currentKeys.add(key);
    const line = (quantity: number): InventoryLine => ({
      productId: String(item.productId),
      sku: item.sku,
      quantity,
      name: item.name,
    });
    const want = wanted.get(key);
    if (!want) {
      release.push(line(item.quantity));
      continue;
    }
    if (want.quantity > item.quantity)
      reserve.push(line(want.quantity - item.quantity));
    if (want.quantity < item.quantity)
      release.push(line(item.quantity - want.quantity));
    kept.push({ ...item, quantity: want.quantity });
  }
  const added = [...wanted.entries()]
    .filter(([key]) => !currentKeys.has(key))
    .map(([, item]) => item);
  const changed = added.length > 0 || reserve.length > 0 || release.length > 0;
  return { kept, added, reserve, release, changed };
}

/** Tạm tính và khối lượng của danh sách dòng hàng (khối lượng thiếu lấy `defaultWeight`). */
export function sumItems(items: OrderItem[], defaultWeight: number) {
  let subtotal = 0;
  let totalWeight = 0;
  for (const item of items) {
    subtotal += item.price * item.quantity;
    totalWeight +=
      (item.weight && item.weight > 0 ? item.weight : defaultWeight) *
      item.quantity;
  }
  if (!Number.isSafeInteger(subtotal))
    throw new ConflictException('Tổng tiền đơn hàng vượt giới hạn.');
  return { subtotal, totalWeight };
}

type AddressLike = Partial<OrderShippingAddress> | undefined;

const text = (value: unknown) =>
  typeof value === 'string' ? value.trim() : (value ?? '');

/** Đổi tỉnh / quận / phường → phải tính lại phí ship. */
export function locationChanged(before: AddressLike, after: AddressLike) {
  const fields = [
    'provinceId',
    'districtId',
    'wardId',
    'provinceName',
    'wardName',
  ] as const;
  return fields.some((field) => text(before?.[field]) !== text(after?.[field]));
}

/** Đổi bất kỳ thông tin người nhận nào → vận đơn đã tạo không còn đúng. */
export function addressChanged(before: AddressLike, after: AddressLike) {
  return (
    locationChanged(before, after) ||
    (['receiver', 'phone', 'detail'] as const).some(
      (field) => text(before?.[field]) !== text(after?.[field]),
    )
  );
}

/**
 * Quyết toán khi tổng tiền đổi:
 * - chưa thanh toán: được đổi tự do (khách trả theo tổng mới);
 * - đang có tiền chuyển khoản chưa đủ: chặn để không lệch đối soát;
 * - đã thanh toán: chỉ được giảm, phần giảm tạo yêu cầu hoàn tiền.
 */
export function settleEditedTotal(input: {
  oldTotal: number;
  newTotal: number;
  paid: boolean;
  receivedAmount: number;
}) {
  if (!Number.isSafeInteger(input.newTotal) || input.newTotal < 0)
    throw new ConflictException('Tổng tiền đơn hàng không hợp lệ.');
  if (input.newTotal === input.oldTotal) return { refund: 0 };
  if (!input.paid && input.receivedAmount > 0)
    throw new ConflictException(
      'Đơn đang có khoản chuyển khoản chưa khớp, hãy xử lý thanh toán trước khi đổi tổng tiền.',
    );
  if (!input.paid) return { refund: 0 };
  if (input.newTotal > input.oldTotal)
    throw new ConflictException(
      'Đơn đã thanh toán, không thể tăng tổng tiền. Hãy tạo đơn bổ sung cho phần chênh lệch.',
    );
  return { refund: input.oldTotal - input.newTotal };
}
