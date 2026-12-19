import { BadRequestException } from '@nestjs/common';

export type ReceiptProduct = {
  _id: { toString(): string };
  name: string;
  variants: {
    sku: string;
    color?: { name?: string };
    options?: Record<string, unknown>;
  }[];
};

export type RequestedReceiptLine = {
  productId: string;
  sku: string;
  quantity: number;
  unitCost: number;
};

/** "Titan tự nhiên · 256GB" — để phiếu nhập đọc được mà không cần tra SKU. */
export function variantLabel(variant: ReceiptProduct['variants'][number]) {
  const storage = variant.options?.storage;
  return (
    [variant.color?.name, typeof storage === 'string' ? storage : undefined]
      .filter(Boolean)
      .join(' · ') || undefined
  );
}

/** Kiểm từng dòng phiếu nhập (sản phẩm/SKU có thật, không lặp SKU) và tính thành tiền. */
export function buildReceiptLines(
  requested: RequestedReceiptLine[],
  products: ReceiptProduct[],
) {
  const productsById = new Map(
    products.map((product) => [product._id.toString(), product]),
  );
  const seen = new Set<string>();
  let totalQuantity = 0;
  let totalCost = 0;
  const items = requested.map((line) => {
    if (seen.has(line.sku))
      throw new BadRequestException(
        `SKU ${line.sku} bị lặp trong phiếu nhập, hãy gộp thành một dòng.`,
      );
    seen.add(line.sku);
    const product = productsById.get(line.productId);
    if (!product)
      throw new BadRequestException(
        `Không tìm thấy sản phẩm của SKU ${line.sku}.`,
      );
    const variant = product.variants.find((item) => item.sku === line.sku);
    if (!variant)
      throw new BadRequestException(
        `"${product.name}" không có phiên bản ${line.sku}.`,
      );
    const lineTotal = line.quantity * line.unitCost;
    totalQuantity += line.quantity;
    totalCost += lineTotal;
    if (!Number.isSafeInteger(totalCost))
      throw new BadRequestException('Tổng tiền phiếu nhập vượt giới hạn.');
    return {
      productId: line.productId,
      sku: line.sku,
      name: product.name,
      variantLabel: variantLabel(variant),
      quantity: line.quantity,
      unitCost: line.unitCost,
      lineTotal,
    };
  });
  return { items, totalQuantity, totalCost };
}

/** PN000041 → PN000042. Mã lạ / chưa có phiếu nào → PN000001. */
export function nextReceiptCode(lastCode: string | undefined) {
  const current = Number(/^PN(\d+)$/.exec(lastCode ?? '')?.[1] ?? 0);
  return `PN${String(current + 1).padStart(6, '0')}`;
}
