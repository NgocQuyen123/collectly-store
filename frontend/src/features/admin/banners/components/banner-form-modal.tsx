"use client";

import { useState } from "react";
import type { Banner } from "@/features/home/types";
import { errorText } from "@/lib/api";
import { AdminField } from "../../components/admin-field";
import { AdminModal } from "../../components/admin-modal";
import { adminFieldClassName, adminPrimaryButtonClassName, adminSecondaryButtonClassName } from "../../components/form-styles";
import { createBanner, updateBanner } from "../api";
import { bannerToForm, formToBannerInput, validateBanner, type BannerForm } from "../banner-model";
import { BannerImageField } from "./banner-image-field";

type Props = { banner: Banner | null; onClose: () => void; onSaved: (message: string) => void };

/** Tạo / sửa banner trang chủ (UC36). */
export function BannerFormModal({ banner, onClose, onSaved }: Props) {
  const [form, setForm] = useState<BannerForm>(() => bannerToForm(banner));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const patch = (change: Partial<BannerForm>) => setForm((current) => ({ ...current, ...change }));

  async function submit() {
    const problem = validateBanner(form);
    if (problem) return setError(problem);
    setBusy(true);
    setError("");
    try {
      const input = formToBannerInput(form);
      if (banner) await updateBanner(banner._id, input);
      else await createBanner(input);
      onSaved(banner ? "Đã cập nhật banner." : "Đã thêm banner.");
    } catch (cause) {
      setError(errorText(cause, "Không thể lưu banner."));
    } finally {
      setBusy(false);
    }
  }

  return (
    <AdminModal
      wide
      title={banner ? "Sửa banner" : "Thêm banner"}
      onClose={onClose}
      footer={
        <>
          <button type="button" className={adminSecondaryButtonClassName} onClick={onClose}>
            Đóng
          </button>
          <button type="button" className={adminPrimaryButtonClassName} disabled={busy} onClick={() => void submit()}>
            {busy ? "Đang lưu…" : "Lưu"}
          </button>
        </>
      }
    >
      {error && <p className="border-l-4 border-[#d63638] bg-[#fcf0f1] px-3 py-2">{error}</p>}
      <BannerImageField label="Ảnh máy tính *" hint="Khuyến nghị 2400×1000, dưới 2MB." value={form.image} onChange={(image) => patch({ image })} />
      <BannerImageField label="Ảnh điện thoại" hint="Khuyến nghị 1080×1350. Bỏ trống sẽ dùng ảnh máy tính." value={form.mobileImage} onChange={(mobileImage) => patch({ mobileImage })} />
      <div className="grid gap-3 sm:grid-cols-2">
        <AdminField label="Tiêu đề *">
          <input className={adminFieldClassName} value={form.title} maxLength={120} onChange={(event) => patch({ title: event.target.value })} />
        </AdminField>
        <AdminField label="Mô tả ngắn">
          <input className={adminFieldClassName} value={form.subtitle} maxLength={200} onChange={(event) => patch({ subtitle: event.target.value })} />
        </AdminField>
        <AdminField label="Liên kết" hint="VD: /cua-hang/iphone hoặc /san-pham/<id sản phẩm>">
          <input className={adminFieldClassName} value={form.link} maxLength={300} onChange={(event) => patch({ link: event.target.value })} />
        </AdminField>
        <AdminField label="Chữ trên nút">
          <input className={adminFieldClassName} value={form.ctaLabel} maxLength={40} placeholder="Mua ngay" onChange={(event) => patch({ ctaLabel: event.target.value })} />
        </AdminField>
        <AdminField label="Vị trí">
          <select className={adminFieldClassName} value={form.position} onChange={(event) => patch({ position: event.target.value as BannerForm["position"] })}>
            <option value="hero">Banner chính (trình chiếu đầu trang)</option>
            <option value="promo">Ô khuyến mãi</option>
          </select>
        </AdminField>
        <AdminField label="Màu chữ">
          <select className={adminFieldClassName} value={form.theme} onChange={(event) => patch({ theme: event.target.value as BannerForm["theme"] })}>
            <option value="light">Chữ tối trên nền sáng</option>
            <option value="dark">Chữ sáng trên nền tối</option>
          </select>
        </AdminField>
        <AdminField label="Thứ tự">
          <input type="number" className={adminFieldClassName} value={form.sortOrder} onChange={(event) => patch({ sortOrder: Number(event.target.value) })} />
        </AdminField>
        <div />
        <AdminField label="Hiển thị từ">
          <input type="date" className={adminFieldClassName} value={form.startsAt} onChange={(event) => patch({ startsAt: event.target.value })} />
        </AdminField>
        <AdminField label="Đến">
          <input type="date" className={adminFieldClassName} value={form.endsAt} onChange={(event) => patch({ endsAt: event.target.value })} />
        </AdminField>
      </div>
      <label className="flex items-center gap-2">
        <input type="checkbox" checked={form.isActive} onChange={(event) => patch({ isActive: event.target.checked })} />
        Hiển thị
      </label>
    </AdminModal>
  );
}
