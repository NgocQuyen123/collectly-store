import type { ReactNode } from "react";
import type { Product } from "../types";
import { ProductCard } from "./product-card";

/** Kệ sản phẩm cuộn ngang có tiêu đề. */
export function ProductShelf({ title, products, action }: { title: ReactNode; products: Product[]; action?: ReactNode }) {
  if (!products.length) return null;
  return (
    <section className="section">
      <div className="row-between">
        <h2 className="section-title">{title}</h2>
        {action}
      </div>
      <div className="shelf">
        {products.map((product) => (
          <ProductCard key={product._id} product={product} />
        ))}
      </div>
    </section>
  );
}
