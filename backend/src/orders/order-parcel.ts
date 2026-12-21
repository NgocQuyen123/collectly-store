/** Thông số gói hàng của một đơn, tính từ khối lượng / kích thước đã khai ở sản phẩm (UC28). */

export type ParcelProduct = {
  _id: { toString(): string };
  weight?: number;
  length?: number;
  width?: number;
  height?: number;
};

export type ParcelItem = {
  productId: { toString(): string };
  name: string;
  quantity: number;
  /** Khối lượng chụp lại lúc đặt hàng, dùng khi sản phẩm không còn khai báo. */
  weight?: number;
};

/** Giới hạn kích thước mỗi chiều, khớp `CreateWaybillDto`. */
const MAX_SIDE_CM = 500;

const positive = (value?: number) => (value && value > 0 ? value : undefined);

/**
 * Khối lượng = tổng theo số lượng. Kích thước: xếp chồng các sản phẩm lên nhau,
 * nên dài/rộng lấy lớn nhất, cao cộng dồn.
 */
export function buildParcel(
  items: ParcelItem[],
  products: ParcelProduct[],
  defaultWeight: number,
) {
  const byId = new Map(products.map((item) => [item._id.toString(), item]));
  const missing = new Set<string>();
  let weight = 0;
  let length = 0;
  let width = 0;
  let height = 0;
  const lines = items.map((item) => {
    const product = byId.get(item.productId.toString());
    const unitWeight =
      positive(product?.weight) ?? positive(item.weight) ?? defaultWeight;
    const size = {
      length: positive(product?.length),
      width: positive(product?.width),
      height: positive(product?.height),
    };
    if (
      !positive(product?.weight) ||
      !size.length ||
      !size.width ||
      !size.height
    )
      missing.add(item.name);
    weight += unitWeight * item.quantity;
    length = Math.max(length, size.length ?? 0);
    width = Math.max(width, size.width ?? 0);
    height += (size.height ?? 0) * item.quantity;
    return { ...size, weight: unitWeight };
  });
  const side = (value: number) => Math.min(Math.round(value), MAX_SIDE_CM);
  return {
    weight: Math.round(weight),
    length: side(length),
    width: side(width),
    height: side(height),
    /** Cùng thứ tự với `items`. */
    lines,
    /** Sản phẩm thiếu khối lượng hoặc kích thước. */
    missing: [...missing],
  };
}
