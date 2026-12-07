import { Suspense } from "react";
import { LoadingMessage } from "@/components/feedback";
import { ProductDetail } from "@/features/products/product-detail";

export default function ProductDetailPage() {
  return (
    <main className="page-shell">
      <Suspense fallback={<LoadingMessage />}>
        <ProductDetail />
      </Suspense>
    </main>
  );
}
