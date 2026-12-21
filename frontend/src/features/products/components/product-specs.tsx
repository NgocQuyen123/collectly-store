import type { Product } from "../types";

/** Mô tả và bảng thông số kỹ thuật, trong thẻ trắng bo góc trên nền xám. */
export function ProductSpecs({ product }: { product: Product }) {
  const specs = product.specs ?? [];
  const physical = [
    product.weight ? { name: "Khối lượng", value: `${product.weight} g` } : null,
    product.length && product.width && product.height
      ? { name: "Kích thước", value: `${product.length} × ${product.width} × ${product.height} cm` }
      : null,
  ].filter((item) => item !== null);
  const rows = [...specs, ...physical];
  if (!product.description && !rows.length) return null;
  return (
    <section className="pdp-card" aria-labelledby="specs-title">
      <h2 id="specs-title" className="pdp-section-title">
        Thông tin sản phẩm. <span>Mọi chi tiết bạn cần biết.</span>
      </h2>
      {product.description && <div className="pdp-description">{product.description}</div>}
      {rows.length > 0 && (
        <dl className="pdp-specs">
          {rows.map((row) => (
            <div key={row.name} className="pdp-spec-row">
              <dt>{row.name}</dt>
              <dd>{row.value}</dd>
            </div>
          ))}
        </dl>
      )}
    </section>
  );
}
