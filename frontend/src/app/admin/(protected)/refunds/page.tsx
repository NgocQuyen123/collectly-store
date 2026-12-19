import { AdminRefunds } from "@/features/admin/payments/admin-refunds";
import { Suspense } from "react";

export default function Page() {
  return <Suspense fallback={null}><AdminRefunds /></Suspense>;
}
