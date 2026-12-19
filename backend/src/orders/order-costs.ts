/**
 * Giá vốn (`items.costPrice`) chỉ dùng cho báo cáo lãi gộp: bỏ khỏi đơn trước khi trả về API
 * (khách hàng, và nhân viên xử lý đơn — quyền "đơn hàng" không đồng nghĩa được xem giá vốn).
 */
export function withoutCosts<T extends { items: { costPrice?: number }[] }>(
  order: T,
): T {
  return { ...order, items: itemsWithoutCosts(order.items) };
}

export function itemsWithoutCosts<T extends { costPrice?: number }>(
  items: T[],
): T[] {
  return items.map((item) => {
    const visible = { ...item };
    delete visible.costPrice;
    return visible;
  });
}
