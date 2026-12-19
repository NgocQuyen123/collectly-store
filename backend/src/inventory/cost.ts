/**
 * Giá vốn bình quân gia quyền sau một lần nhập hàng (làm tròn tới đồng).
 * Chưa có giá vốn cũ, hoặc tồn kho cũ ≤ 0 → lấy luôn giá nhập lần này.
 */
export function weightedAverageCost(
  oldStock: number,
  oldCost: number | undefined,
  quantity: number,
  unitCost: number,
) {
  const stockBefore = Math.max(0, oldStock);
  if (oldCost === undefined || stockBefore === 0) return Math.round(unitCost);
  return Math.round(
    (stockBefore * oldCost + quantity * unitCost) / (stockBefore + quantity),
  );
}

/** Biến thể vừa xuống tới ngưỡng "sắp hết" (trước đó còn trên ngưỡng) → cần báo. */
export function crossedLowStock(
  before: number,
  after: number,
  threshold: number,
) {
  return after <= threshold && before > threshold;
}
