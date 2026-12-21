"use client";

import { useState } from "react";
import { errorText, uploadImage } from "@/lib/api";
import { useConfirm } from "../../hooks/useConfirm";
import { createCampaign, previewAudience, updateCampaign } from "../api";
import type { Campaign, CampaignAudience, CampaignInput } from "../types";

export type CampaignForm = Omit<CampaignInput, "scheduledAt" | "sendNow"> & { scheduledAt: string };

const toLocalInput = (iso?: string) => {
  if (!iso) return "";
  const date = new Date(iso);
  return new Date(date.getTime() - date.getTimezoneOffset() * 60_000).toISOString().slice(0, 16);
};

function initialForm(campaign: Campaign | null): CampaignForm {
  return {
    name: campaign?.name ?? "",
    title: campaign?.title ?? "",
    body: campaign?.body ?? "",
    image: campaign?.image ?? "",
    link: campaign?.link ?? "",
    couponCode: campaign?.couponCode ?? "",
    audience: campaign?.audience ?? { type: "all", provinceIds: [], productIds: [] },
    sendWeb: campaign?.sendWeb ?? true,
    sendEmail: campaign?.sendEmail ?? false,
    scheduledAt: toLocalInput(campaign?.scheduledAt),
  };
}

function validate(form: CampaignForm): string | null {
  if (!form.name.trim()) return "Vui lòng nhập tên chiến dịch.";
  if (!form.title.trim()) return "Vui lòng nhập tiêu đề thông báo.";
  if (!form.body.trim()) return "Vui lòng nhập nội dung.";
  if (!form.sendWeb && !form.sendEmail) return "Chọn ít nhất một kênh gửi.";
  if (form.audience.type === "province" && form.audience.provinceIds.length === 0) return "Chọn ít nhất một tỉnh/thành.";
  if (form.audience.type === "purchased" && form.audience.productIds.length === 0) return "Chọn ít nhất một sản phẩm.";
  return null;
}

/** Form chiến dịch: ước tính số người nhận, tải ảnh, lưu nháp / hẹn giờ / gửi ngay. */
export function useCampaignForm(campaign: Campaign | null, onSaved: (message: string) => void) {
  const { confirm, dialog } = useConfirm();
  const [form, setForm] = useState<CampaignForm>(() => initialForm(campaign));
  const [audienceCount, setAudienceCount] = useState<number | null>(null);
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");

  const patch = (change: Partial<CampaignForm>) => setForm((current) => ({ ...current, ...change }));
  const setAudience = (change: Partial<CampaignAudience>) => {
    setAudienceCount(null);
    setForm((current) => ({ ...current, audience: { ...current.audience, ...change } }));
  };

  async function run(label: string, task: () => Promise<void>) {
    setBusy(label);
    setError("");
    try {
      await task();
    } catch (cause) {
      setError(errorText(cause));
    } finally {
      setBusy("");
    }
  }

  const countAudience = () => run("Đang đếm…", async () => setAudienceCount((await previewAudience(form.audience)).count));
  const upload = (file: File) => run("Đang tải ảnh…", async () => patch({ image: await uploadImage(file) }));

  async function save(sendNow: boolean) {
    const problem = validate(form);
    if (problem) return setError(problem);
    if (sendNow) {
      const ok = await confirm({
        title: "Gửi chiến dịch",
        message: "Gửi chiến dịch ngay cho toàn bộ người nhận?",
        confirmLabel: "Gửi ngay",
      });
      if (!ok) return;
    }
    const input: CampaignInput = {
      ...form,
      name: form.name.trim(),
      title: form.title.trim(),
      body: form.body.trim(),
      image: form.image || undefined,
      link: form.link?.trim() || undefined,
      couponCode: form.couponCode?.trim() || undefined,
      scheduledAt: form.scheduledAt ? new Date(form.scheduledAt).toISOString() : undefined,
      sendNow: sendNow || undefined,
    };
    void run("Đang lưu…", async () => {
      if (campaign) await updateCampaign(campaign._id, input);
      else await createCampaign(input);
      onSaved(sendNow ? "Đã gửi chiến dịch." : input.scheduledAt ? "Đã hẹn giờ gửi chiến dịch." : "Đã lưu nháp chiến dịch.");
    });
  }

  return { form, patch, setAudience, audienceCount, countAudience, upload, save, busy, error, dialog };
}
