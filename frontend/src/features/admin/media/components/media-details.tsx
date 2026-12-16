"use client";

import { useState } from "react";
import { Img } from "@/components/ui/img";
import { formatDateTime } from "@/lib/format";
import { adminDangerButtonClassName, adminFieldClassName } from "../../components/form-styles";
import { fileName, folderLabel, formatBytes, type MediaItem } from "../types";

type Props = { item: MediaItem; canDelete: boolean; deleting: boolean; onDelete: (item: MediaItem) => void };

/** Cột "Chi tiết tệp đính kèm" kiểu WordPress: xem trước, thông tin, URL, xoá. */
export function MediaDetails({ item, canDelete, deleting, onDelete }: Props) {
  const [copied, setCopied] = useState("");

  function copy() {
    void navigator.clipboard?.writeText(item.url).then(() => setCopied(item.url));
  }

  return (
    <aside className="min-w-0 border border-[#dcdcde] bg-[#f6f7f7] p-3 text-[12px] text-[#3c434a]">
      <h3 className="mb-2 text-[11px] font-semibold uppercase text-[#646970]">Chi tiết ảnh</h3>
      <a href={item.url} target="_blank" rel="noreferrer" className="block border border-[#dcdcde] bg-white">
        <Img src={item.url} alt={fileName(item)} className="max-h-56 w-full object-contain" />
      </a>
      <dl className="mt-2 space-y-0.5 break-all">
        <div>
          <dt className="inline font-semibold">Tên tệp: </dt>
          <dd className="inline">{fileName(item)}</dd>
        </div>
        <div>
          <dt className="inline font-semibold">Thư mục: </dt>
          <dd className="inline">{folderLabel(item.folder)}</dd>
        </div>
        <div>
          <dt className="inline font-semibold">Ngày tải lên: </dt>
          <dd className="inline">{item.createdAt ? formatDateTime(item.createdAt) : "—"}</dd>
        </div>
        <div>
          <dt className="inline font-semibold">Kích thước: </dt>
          <dd className="inline">{item.width && item.height ? `${item.width} × ${item.height} px` : "—"}</dd>
        </div>
        <div>
          <dt className="inline font-semibold">Dung lượng: </dt>
          <dd className="inline">{formatBytes(item.bytes)}</dd>
        </div>
      </dl>
      <label className="mt-2 block">
        <span className="mb-1 block font-semibold">URL ảnh</span>
        <input readOnly className={adminFieldClassName} value={item.url} onFocus={(event) => event.target.select()} />
      </label>
      <div className="mt-2 flex flex-wrap items-center gap-3">
        <button type="button" className="text-[#2271b1] hover:underline" onClick={copy}>
          {copied === item.url ? "Đã sao chép ✓" : "Sao chép URL"}
        </button>
        <a href={item.url} target="_blank" rel="noreferrer" className="text-[#2271b1] hover:underline">
          Mở ảnh gốc ↗
        </a>
      </div>
      {canDelete && (
        <button
          type="button"
          className={`${adminDangerButtonClassName} mt-3`}
          disabled={deleting}
          onClick={() => onDelete(item)}
        >
          {deleting ? "Đang xoá…" : "Xoá vĩnh viễn"}
        </button>
      )}
    </aside>
  );
}
