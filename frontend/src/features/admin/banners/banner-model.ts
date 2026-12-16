import type { Banner } from "@/features/home/types";
import { toDateInput } from "@/lib/format";
import type { BannerInput } from "./api";

export type BannerForm = Omit<BannerInput, "startsAt" | "endsAt"> & { startsAt: string; endsAt: string };

export function bannerToForm(banner: Banner | null): BannerForm {
  return {
    title: banner?.title ?? "",
    subtitle: banner?.subtitle ?? "",
    image: banner?.image ?? "",
    mobileImage: banner?.mobileImage ?? "",
    link: banner?.link ?? "",
    ctaLabel: banner?.ctaLabel ?? "",
    position: banner?.position ?? "hero",
    theme: banner?.theme ?? "light",
    sortOrder: banner?.sortOrder ?? 0,
    isActive: banner?.isActive ?? true,
    startsAt: banner?.startsAt ? toDateInput(new Date(banner.startsAt)) : "",
    endsAt: banner?.endsAt ? toDateInput(new Date(banner.endsAt)) : "",
  };
}

export function validateBanner(form: BannerForm): string | null {
  if (!form.title.trim()) return "Vui lòng nhập tiêu đề.";
  if (!form.image) return "Vui lòng tải ảnh banner.";
  if (form.startsAt && form.endsAt && form.endsAt < form.startsAt) return "Ngày kết thúc phải sau ngày bắt đầu.";
  return null;
}

/** Chuỗi rỗng → undefined để backend bỏ qua (DTO kiểm URL). */
export function formToBannerInput(form: BannerForm): BannerInput {
  const optional = (value?: string) => value?.trim() || undefined;
  return {
    title: form.title.trim(),
    subtitle: optional(form.subtitle),
    image: form.image,
    mobileImage: optional(form.mobileImage),
    link: optional(form.link),
    ctaLabel: optional(form.ctaLabel),
    position: form.position,
    theme: form.theme,
    sortOrder: Math.round(form.sortOrder),
    isActive: form.isActive,
    startsAt: form.startsAt ? new Date(`${form.startsAt}T00:00:00`).toISOString() : undefined,
    endsAt: form.endsAt ? new Date(`${form.endsAt}T23:59:59`).toISOString() : undefined,
  };
}
