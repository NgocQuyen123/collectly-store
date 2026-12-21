"use client";

import { useState } from "react";
import { getStoreProfile, updateStoreProfile } from "@/features/store-profile/api";
import type { StoreProfile } from "@/features/store-profile/types";
import { useApiQuery } from "@/lib/use-api-query";
import { useAdminAction } from "../../hooks/useAdminAction";

export function useStoreProfileForm() {
  const query = useApiQuery("admin-store-profile", getStoreProfile);
  const action = useAdminAction();
  const [edits, setEdits] = useState<Partial<StoreProfile>>({});
  const value = query.data ? { ...query.data, ...edits } : undefined;

  return {
    value,
    error: query.error,
    action,
    set: (patch: Partial<StoreProfile>) => setEdits((current) => ({ ...current, ...patch })),
    async save() {
      if (!value) return;
      await action.run(() => updateStoreProfile(value), "Đã lưu thông tin người bán.");
    },
  };
}
