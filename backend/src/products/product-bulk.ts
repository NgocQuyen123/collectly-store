/** Đổi giá theo phần trăm, làm tròn tới 1.000đ, không âm. */
export function adjustPrice(price: number, percent: number) {
  const next = Math.round((price * (100 + percent)) / 100 / 1000) * 1000;
  return Math.max(0, next);
}

/** Mã SKU cho bản sao: thêm hậu tố -COPY, trùng thì -COPY2, -COPY3… */
export function copySku(sku: string, taken: Set<string>) {
  for (let index = 1; ; index += 1) {
    const candidate = `${sku}-COPY${index === 1 ? '' : index}`;
    if (!taken.has(candidate)) return candidate;
  }
}

/** Tóm tắt một sản phẩm cho bảng quản trị: khoảng giá, tổng tồn, phiên bản sắp hết. */
export function summarizeVariants(
  variants: { price: number; stock: number }[],
  threshold: number,
) {
  const prices = variants.map((variant) => variant.price);
  const totalStock = variants.reduce((sum, variant) => sum + variant.stock, 0);
  return {
    minPrice: prices.length ? Math.min(...prices) : 0,
    maxPrice: prices.length ? Math.max(...prices) : 0,
    totalStock,
    variantCount: variants.length,
    outOfStock: variants.every((variant) => variant.stock <= 0),
    lowStockVariants: variants.filter(
      (variant) => variant.stock > 0 && variant.stock <= threshold,
    ).length,
  };
}
