import { api } from "@/lib/api";
import type { Campaign, CampaignAudience, CampaignInput } from "./types";

export const getCampaigns = () => api<Campaign[]>("/admin/campaigns");

export const previewAudience = (audience: CampaignAudience) =>
  api<{ count: number }>("/admin/campaigns/audience-preview", { method: "POST", body: JSON.stringify({ audience }) });

/** `sendNow: true` → backend gửi ngay sau khi tạo. */
export const createCampaign = (input: CampaignInput) => api<Campaign>("/admin/campaigns", { method: "POST", body: JSON.stringify(input) });

export const updateCampaign = (id: string, input: CampaignInput) =>
  api<Campaign>(`/admin/campaigns/${id}`, { method: "PATCH", body: JSON.stringify(input) });

export const sendCampaign = (id: string) => api<Campaign>(`/admin/campaigns/${id}/send`, { method: "POST" });

export const cancelCampaign = (id: string) => api<Campaign>(`/admin/campaigns/${id}/cancel`, { method: "PATCH" });
