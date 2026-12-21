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

/**
 * Cần báo khi biến thể vừa xuống tới ngưỡng "sắp hết" (trước đó còn trên ngưỡng), hoặc vừa về 0 ("hết hàng")
 * dù trước đó đã nằm dưới ngưỡng — nếu không, hàng đã sắp hết rồi bán nốt sẽ không bao giờ có cảnh báo hết hàng.
 */
export function crossedLowStock(
  before: number,
  after: number,
  threshold: number,
) {
  if (after <= 0) return before > 0;
  return after <= threshold && before > threshold;
}
