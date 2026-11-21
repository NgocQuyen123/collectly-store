import { ProductDetail } from "@/features/products/product-detail";
import { LoadingMessage } from "@/components/feedback";
import { Suspense } from "react";

export default function ProductDetailPage() {
  return <main className="page-shell"><Suspense fallback={<LoadingMessage />}><ProductDetail /></Suspense></main>;
}
