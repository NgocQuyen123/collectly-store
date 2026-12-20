import { LoadingMessage } from "@/components/feedback";
import { Suspense } from "react";
import { ProductComparePage } from "@/features/products/product-compare-page";

export default function Page() {
  return (
    <Suspense fallback={<LoadingMessage />}>
      <ProductComparePage />
    </Suspense>
  );
}
