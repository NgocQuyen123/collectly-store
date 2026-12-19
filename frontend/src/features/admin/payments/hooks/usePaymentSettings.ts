"use client";

import { useState } from "react";
import { useApiQuery } from "@/lib/use-api-query";
import { useAdminAction } from "../../hooks/useAdminAction";
import { getPaymentSettings, updatePaymentSettings, type PaymentSettingsInput } from "../settings-api";

export function usePaymentSettings() {
  const query = useApiQuery("admin-payment-settings", getPaymentSettings);
  const action = useAdminAction();
  const [edits, setEdits] = useState<Partial<PaymentSettingsInput>>({});
  const value = {
    bankName: edits.bankName ?? query.data?.bankName ?? "",
    bankAccount: edits.bankAccount ?? query.data?.bankAccount ?? "",
    webhookSecret: edits.webhookSecret ?? "",
  };

  return {
    settings: query.data,
    error: query.error,
    action,
    value,
    set: (patch: Partial<PaymentSettingsInput>) => setEdits((current) => ({ ...current, ...patch })),
    async save() {
      const saved = await action.run(
        () => updatePaymentSettings({ ...value, webhookSecret: value.webhookSecret || undefined }),
        "Đã lưu cấu hình SePay.",
      );
      if (!saved) return;
      setEdits({});
      query.reload();
    },
  };
}
