"use client";

import { useId } from "react";
import { Img } from "@/components/ui/img";
import { LibraryPickButton } from "../../media/components/library-pick-button";
import { AdminField } from "../../components/admin-field";
import {
  adminFieldClassName,
  adminPrimaryButtonClassName,
  adminSecondaryButtonClassName,
} from "../../components/form-styles";
import type { CardDraft } from "../store-shelf-model";

type Props = {
  draft: CardDraft;
  isNew: boolean;
  /** Vị trí hiển thị (từ 1) và vị trí lớn nhất được chọn. */
  position: number;
  maxPosition: number;
  uploading: boolean;
  error: string;
  onPatch: (change: Partial<CardDraft>) => void;
  onPosition: (position: number) => void;
  onUpload: (file: File) => void;
  onSave: () => void;
  onCancel: () => void;
};

/** Soạn thẻ quảng bá: ảnh phủ kín + chữ góc trên như thẻ "Gì cũng tuyệt hơn khi phối hợp.", có xem trước. */
export function CardEditor({ draft, isNew, position, maxPosition, uploading, error, ...actions }: Props) {
  const fileId = useId();
  return (
    <section className="min-w-0 border border-[#2271b1] p-3">
      <h3 className="mb-2 font-semibold text-[#1d2327]">{isNew ? "Thêm thẻ quảng bá" : "Sửa thẻ quảng bá"}</h3>
      {error && <p className="mb-2 border-l-4 border-[#d63638] bg-[#fcf0f1] px-3 py-1.5">{error}</p>}
      <div className="flex gap-3">
        {/* Bấm vào bản xem trước cũng mở hộp chọn ảnh. */}
        <label htmlFor={fileId} className={uploading ? "cursor-wait" : "cursor-pointer"} title="Chọn ảnh cho thẻ">
          <CardPreview draft={draft} />
        </label>
        <div className="min-w-0 flex-1 space-y-1.5 text-[12px]">
          <input
            id={fileId}
            type="file"
            accept="image/png,image/jpeg,image/webp"
            disabled={uploading}
            className="hidden"
            onChange={(event) => {
              const file = event.target.files?.[0];
              if (file) actions.onUpload(file);
              event.target.value = "";
            }}
          />
          <div className="flex flex-wrap items-center gap-2">
            <label
              htmlFor={fileId}
              aria-disabled={uploading}
              className={`inline-flex items-center rounded-[2px] border border-[#2271b1] bg-white px-2.5 py-1 font-medium text-[#2271b1] hover:bg-[#f0f6fc] ${
                uploading ? "cursor-wait opacity-60" : "cursor-pointer"
              }`}
            >
              {uploading ? "Đang tải lên…" : draft.image ? "Đổi ảnh…" : "Tải ảnh từ máy…"}
            </label>
            <LibraryPickButton onSelect={(url) => actions.onPatch({ image: url })} />
            {draft.image && !uploading && (
              <button
                type="button"
                className="text-[#b32d2e] hover:underline"
                onClick={() => actions.onPatch({ image: "" })}
              >
                Gỡ ảnh
              </button>
            )}
          </div>
          <p className="text-[#646970]">Ảnh tỷ lệ 4:5 (vd 800×1000), JPG/PNG/WebP ≤ 5MB. Chừa 1/3 phía trên cho chữ.</p>
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={draft.theme === "dark"}
              onChange={(event) => actions.onPatch({ theme: event.target.checked ? "dark" : "light" })}
            />
            Chữ trắng (phần trên ảnh tối)
          </label>
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={draft.showArrow}
              onChange={(event) => actions.onPatch({ showArrow: event.target.checked })}
            />
            Hiện nút ↗ góc dưới
          </label>
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={draft.wide}
              onChange={(event) => actions.onPatch({ wide: event.target.checked })}
            />
            Thẻ rộng (480px)
          </label>
        </div>
      </div>
      <div className="mt-3 grid gap-2 sm:grid-cols-2">
        <AdminField label="Nhãn nhỏ" hint="Vd: PHỤ KIỆN MÙA LỄ">
          <input
            className={adminFieldClassName}
            value={draft.eyebrow}
            maxLength={40}
            onChange={(event) => actions.onPatch({ eyebrow: event.target.value })}
          />
        </AdminField>
        <AdminField label="Vị trí trên kệ" hint={`1 = đầu kệ, tối đa ${maxPosition}.`}>
          <input
            type="number"
            min={1}
            max={maxPosition}
            className={adminFieldClassName}
            value={position}
            onChange={(event) => actions.onPosition(Number(event.target.value))}
          />
        </AdminField>
      </div>
      <div className="mt-2 space-y-2">
        <AdminField label="Tiêu đề *">
          <input
            className={adminFieldClassName}
            value={draft.title}
            maxLength={120}
            onChange={(event) => actions.onPatch({ title: event.target.value })}
          />
        </AdminField>
        <AdminField label="Mô tả">
          <input
            className={adminFieldClassName}
            value={draft.subtitle}
            maxLength={160}
            onChange={(event) => actions.onPatch({ subtitle: event.target.value })}
          />
        </AdminField>
        <AdminField label="Liên kết" hint="Vd: /cua-hang/iphone, /san-pham/<id> hoặc https://… (bỏ trống = trang Cửa Hàng).">
          <input
            className={adminFieldClassName}
            value={draft.href}
            maxLength={300}
            onChange={(event) => actions.onPatch({ href: event.target.value })}
          />
        </AdminField>
      </div>
      <div className="mt-3 flex justify-end gap-2">
        <button type="button" className={adminSecondaryButtonClassName} onClick={actions.onCancel}>
          Huỷ
        </button>
        <button type="button" className={adminPrimaryButtonClassName} disabled={uploading} onClick={actions.onSave}>
          {isNew ? "Thêm vào kệ" : "Cập nhật thẻ"}
        </button>
      </div>
    </section>
  );
}

/** Bản thu nhỏ của thẻ lớn trên trang Cửa Hàng (tỷ lệ 4:5). */
function CardPreview({ draft }: { draft: CardDraft }) {
  const text = draft.theme === "dark" ? "text-white" : "text-[#1d1d1f]";
  return (
    <div className="relative aspect-[4/5] w-36 shrink-0 overflow-hidden rounded-[10px] border border-[#dcdcde] bg-[#f5f5f7]">
      {draft.image ? (
        <Img src={draft.image} alt="" className="absolute inset-0 h-full w-full object-cover" />
      ) : (
        <span className="absolute inset-0 grid place-items-center p-2 text-center text-[11px] text-[#646970]">
          Bấm để chọn ảnh
        </span>
      )}
      <span className={`relative block p-2.5 ${text}`}>
        {draft.eyebrow && <span className="block text-[7px] font-semibold uppercase">{draft.eyebrow}</span>}
        <span className="block text-[11px] font-semibold leading-tight">{draft.title || "Tiêu đề thẻ"}</span>
        {draft.subtitle && <span className="mt-0.5 block text-[8px] leading-tight">{draft.subtitle}</span>}
      </span>
      {draft.showArrow && (
        <span className="absolute bottom-2 right-2 grid h-5 w-5 place-items-center rounded-full bg-[#333336]/80 text-[10px] text-white">
          ↗
        </span>
      )}
    </div>
  );
}
