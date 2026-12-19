"use client";

import { AdminField } from "../../components/admin-field";
import { AdminModal } from "../../components/admin-modal";
import { LibraryPickButton } from "../../media/components/library-pick-button";
import {
  adminFieldClassName,
  adminPrimaryButtonClassName,
  adminSecondaryButtonClassName,
  adminTextareaClassName,
} from "../../components/form-styles";
import { useCampaignForm } from "../hooks/useCampaignForm";
import type { Campaign } from "../types";
import { AudiencePicker } from "./audience-picker";

type Props = { campaign: Campaign | null; onClose: () => void; onSaved: (message: string) => void };

/** Soạn chiến dịch thông báo (UC38). */
export function CampaignFormModal({ campaign, onClose, onSaved }: Props) {
  const { form, patch, setAudience, audienceCount, countAudience, upload, save, busy, error, dialog } = useCampaignForm(
    campaign,
    onSaved,
  );
  return (
    <AdminModal
      wide
      title={campaign ? `Sửa chiến dịch — ${campaign.name}` : "Tạo chiến dịch thông báo"}
      onClose={onClose}
      footer={
        <>
          <button type="button" className={adminSecondaryButtonClassName} onClick={onClose}>
            Đóng
          </button>
          <button
            type="button"
            className={adminSecondaryButtonClassName}
            disabled={Boolean(busy)}
            onClick={() => save(false)}
          >
            {form.scheduledAt ? "Lưu & hẹn giờ" : "Lưu nháp"}
          </button>
          <button
            type="button"
            className={adminPrimaryButtonClassName}
            disabled={Boolean(busy)}
            onClick={() => save(true)}
          >
            {busy || "Gửi ngay"}
          </button>
        </>
      }
    >
      {dialog}
      {error && <p className="border-l-4 border-[#d63638] bg-[#fcf0f1] px-3 py-2">{error}</p>}
      <AdminField label="Tên chiến dịch (nội bộ) *">
        <input
          className={adminFieldClassName}
          value={form.name}
          maxLength={150}
          onChange={(event) => patch({ name: event.target.value })}
        />
      </AdminField>
      <AdminField label="Tiêu đề thông báo *">
        <input
          className={adminFieldClassName}
          value={form.title}
          maxLength={150}
          onChange={(event) => patch({ title: event.target.value })}
        />
      </AdminField>
      <AdminField label="Nội dung *">
        <textarea
          className={adminTextareaClassName}
          value={form.body}
          maxLength={2000}
          onChange={(event) => patch({ body: event.target.value })}
        />
      </AdminField>
      <div className="grid gap-3 sm:grid-cols-2">
        <AdminField label="Liên kết khi bấm" hint="VD: /cua-hang/iphone hoặc /san-pham/<id sản phẩm>">
          <input
            className={adminFieldClassName}
            value={form.link}
            maxLength={300}
            onChange={(event) => patch({ link: event.target.value })}
          />
        </AdminField>
        <AdminField label="Mã giảm giá kèm theo">
          <input
            className={`${adminFieldClassName} font-mono uppercase`}
            value={form.couponCode}
            maxLength={40}
            onChange={(event) => patch({ couponCode: event.target.value.toUpperCase() })}
          />
        </AdminField>
      </div>
      <div>
        <span className="mb-1 block text-[13px] font-semibold">Ảnh (tuỳ chọn)</span>
        <div className="flex items-center gap-3">
          {form.image && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={form.image} alt="" className="h-16 w-28 border border-[#dcdcde] object-cover" />
          )}
          <input
            type="file"
            accept="image/png,image/jpeg,image/webp"
            className="text-[12px] file:mr-2 file:cursor-pointer file:rounded-[2px] file:border file:border-solid file:border-[#2271b1] file:bg-white file:px-2.5 file:py-1 file:text-[12px] file:font-medium file:text-[#2271b1] hover:file:bg-[#f0f6fc]"
            onChange={(event) => {
              const file = event.target.files?.[0];
              if (file) void upload(file);
              event.target.value = "";
            }}
          />
          <LibraryPickButton label="Thư viện…" onSelect={(url) => patch({ image: url })} />
          {form.image && (
            <button
              type="button"
              className="text-[12px] text-[#b32d2e] hover:underline"
              onClick={() => patch({ image: "" })}
            >
              Gỡ ảnh
            </button>
          )}
        </div>
      </div>
      <div>
        <span className="mb-1 block text-[13px] font-semibold">Đối tượng nhận</span>
        <AudiencePicker audience={form.audience} onChange={setAudience} />
        <div className="mt-2 flex items-center gap-3">
          <button
            type="button"
            className={adminSecondaryButtonClassName}
            disabled={Boolean(busy)}
            onClick={() => void countAudience()}
          >
            Ước tính số người nhận
          </button>
          {audienceCount !== null && <strong>{audienceCount.toLocaleString("vi-VN")} khách hàng</strong>}
        </div>
      </div>
      <div className="flex flex-wrap gap-5">
        <label className="flex items-center gap-2">
          <input
            type="checkbox"
            checked={form.sendWeb}
            onChange={(event) => patch({ sendWeb: event.target.checked })}
          />
          Thông báo trên web
        </label>
        <label className="flex items-center gap-2">
          <input
            type="checkbox"
            checked={form.sendEmail}
            onChange={(event) => patch({ sendEmail: event.target.checked })}
          />
          Gửi email
        </label>
      </div>
      <AdminField label="Hẹn giờ gửi" hint="Để trống rồi bấm “Gửi ngay” hoặc “Lưu nháp”.">
        <input
          type="datetime-local"
          className={adminFieldClassName}
          value={form.scheduledAt}
          onChange={(event) => patch({ scheduledAt: event.target.value })}
        />
      </AdminField>
    </AdminModal>
  );
}
