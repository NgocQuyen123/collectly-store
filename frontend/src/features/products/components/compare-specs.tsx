import { priceText, type CompareSection } from "../compare-model";
import type { Product } from "../types";

/** Thanh tên + giá các sản phẩm, dính dưới thanh điều hướng khi cuộn qua bảng thông số. */
export function CompareStickyBar({ products, visible }: { products: (Product | null)[]; visible: boolean }) {
  return (
    <div className="cmp-sticky" aria-hidden="true">
      <div className={visible ? "cmp-sticky-inner visible" : "cmp-sticky-inner"}>
        <div className="cmp-cols">
          {products.map((product, slot) => (
            <div key={slot} className="cmp-sticky-cell">
              {product && (
                <>
                  <strong>{product.name}</strong>
                  <span>{priceText(product)}</span>
                </>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/** Các nhóm thông số: tiêu đề nhóm lớn, mỗi hàng có nhãn rồi giá trị theo từng cột. */
export function CompareSpecs({ sections, products }: { sections: CompareSection[]; products: (Product | null)[] }) {
  return (
    <div className="cmp-specs">
      {sections.map((section) => (
        <section key={section.title} className="cmp-section" aria-label={section.title}>
          <h2 className="cmp-section-title">{section.title}</h2>
          {section.rows.map((row) => (
            <div key={row.key} className="cmp-row" role="group" aria-label={row.label}>
              <h3 className="cmp-row-label">{row.label}</h3>
              <div className="cmp-cols">
                {row.values.map((value, slot) => (
                  <p key={slot} className="cmp-cell">
                    {products[slot] ? value || "—" : ""}
                  </p>
                ))}
              </div>
            </div>
          ))}
        </section>
      ))}
    </div>
  );
}
