"use client";

import { EmptyState } from "@/components/empty-state";
import { ErrorMessage, LoadingMessage } from "@/components/feedback";
import { ProductCard } from "./components/product-card";
import { useProducts } from "./hooks/useProducts";

/** Lưới sản phẩm (dùng ở trang chủ và /products). */
export function ProductList() {
  const { products, error, loading } = useProducts();

  return (
    <>
      {loading && <LoadingMessage />}
      {error && <ErrorMessage>{error}</ErrorMessage>}
      {!loading && !error && products.length === 0 && (
        <EmptyState
          icon="✳"
          title="Chưa có sản phẩm"
          description="Sản phẩm sẽ xuất hiện tại đây khi được thêm vào cửa hàng."
        />
      )}
      <div className="product-grid">
        {products.map((product) => (
          <ProductCard key={product._id} product={product} />
        ))}
      </div>
    </>
  );
}
