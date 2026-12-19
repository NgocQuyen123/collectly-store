import { Suspense } from "react";
import { AdminStoreProfile } from "@/features/admin/store-profile/admin-store-profile";

export default function AdminStoreProfilePage() {
  return (
    <Suspense fallback={null}>
      <AdminStoreProfile />
    </Suspense>
  );
}
