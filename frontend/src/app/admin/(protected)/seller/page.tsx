import { AdminPageLoading } from "@/features/admin/components/admin-page-loading";
import { Suspense } from "react";
import { AdminStoreProfile } from "@/features/admin/store-profile/admin-store-profile";

export default function AdminStoreProfilePage() {
  return (
    <Suspense fallback={<AdminPageLoading />}>
      <AdminStoreProfile />
    </Suspense>
  );
}
