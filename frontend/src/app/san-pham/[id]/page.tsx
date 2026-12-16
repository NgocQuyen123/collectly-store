import { Suspense } from "react";
import { LoadingMessage } from "@/components/feedback";
import { ProductDetail } from "@/features/products/product-detail";
import { ProductReviews } from "@/features/reviews/product-reviews";

// Trang chi tiết ghép products + reviews ở tầng app/ để hai feature không import lẫn nhau.
export default function ProductDetailPage() {
  return (
    <Suspense fallback={<LoadingMessage />}>
      <ProductDetail reviews={<ProductReviews />} />
    </Suspense>
  );
}
