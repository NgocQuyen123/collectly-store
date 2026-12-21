import { api } from "@/lib/api";

export type PaymentSettings = {
  bankName: string;
  bankAccount: string;
  secretSource: "database" | "env" | "none";
  secretHint: string;
  webhookPath: string;
};

export type PaymentSettingsInput = { bankName: string; bankAccount: string; webhookSecret?: string };

export const getPaymentSettings = () => api<PaymentSettings>("/admin/payments/settings");

export const updatePaymentSettings = (input: PaymentSettingsInput) =>
  api<PaymentSettings>("/admin/payments/settings", { method: "PUT", body: JSON.stringify(input) });
