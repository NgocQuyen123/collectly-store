"use client";

import { useRef } from "react";
import { AdminModal } from "../../components/admin-modal";
import { adminPrimaryButtonClassName, adminSecondaryButtonClassName } from "../../components/form-styles";
import type { ReportPreview } from "../api";
import { printReport } from "../report-print";

type Props = {
  preview: ReportPreview & { html?: string };
  title: string;
  period: string;
  busy: boolean;
  onDownload: () => void;
  onClose: () => void;
};

/** Xem trước nội dung báo cáo trước khi tải Excel (CSV) hoặc in / lưu PDF. */
export function ReportPreviewModal({ preview, title, period, busy, onDownload, onClose }: Props) {
  const frame = useRef<HTMLIFrameElement>(null);
  return (
    <AdminModal
      title={`${title} · ${period}`}
      onClose={onClose}
      wide="xl"
      footer={
        <>
          <button type="button" className={adminSecondaryButtonClassName} onClick={onClose}>
            Đóng
          </button>
          <button
            type="button"
            className={adminSecondaryButtonClassName}
            onClick={() => {
              if (preview.html) frame.current?.contentWindow?.print();
              else printReport(`${title} (${period})`, preview.headers, preview.rows);
            }}
          >
            In / Lưu PDF
          </button>
          <button type="button" className={adminPrimaryButtonClassName} disabled={busy} onClick={onDownload}>
            Tải Excel (.xlsx)
          </button>
        </>
      }
    >
      {preview.html ? (
        <iframe
          ref={frame}
          title="Báo cáo doanh thu"
          srcDoc={preview.html}
          className="h-[68vh] w-full rounded-lg border border-zinc-200 bg-white"
        />
      ) : (
        <>
          <p className="mb-3 text-[13px] text-zinc-600">
            {preview.total} dòng dữ liệu
            {preview.total > preview.rows.length
              ? ` — đang xem ${preview.rows.length} dòng đầu (file xuất có đủ ${preview.total} dòng)`
              : ""}
            .
          </p>
          <div className="max-h-[60vh] overflow-auto rounded-lg border border-zinc-200">
            <table className="w-full border-collapse text-left text-[12px]">
              <thead className="sticky top-0 bg-zinc-100">
                <tr>
                  {preview.headers.map((header) => (
                    <th key={header} className="whitespace-nowrap border-b border-zinc-200 px-3 py-2 font-semibold">
                      {header}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {preview.rows.map((row, index) => (
                  <tr key={index} className="odd:bg-white even:bg-zinc-50">
                    {row.map((cell, column) => (
                      <td key={column} className="whitespace-nowrap border-b border-zinc-100 px-3 py-1.5">
                        {String(cell)}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </AdminModal>
  );
}
