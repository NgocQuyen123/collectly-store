"use client";

import { useRef } from "react";
import { AdminModal } from "../../components/admin-modal";
import { adminPrimaryButtonClassName, adminSecondaryButtonClassName } from "../../components/form-styles";
import type { ProductImportResult } from "../types";

/** Nút chọn file .xlsx để cập nhật giá / tồn kho / giá vốn theo SKU. */
export function ProductImportButton({ busy, onImport }: { busy: boolean; onImport: (file: File) => void }) {
  const input = useRef<HTMLInputElement>(null);
  return (
    <>
      <button
        type="button"
        className={adminSecondaryButtonClassName}
        disabled={busy}
        title="Dùng file xuất ra làm mẫu: sửa Giá bán, Giá gốc, Tồn kho, Giá vốn theo SKU rồi nhập lại"
        onClick={() => input.current?.click()}
      >
        Nhập Excel
      </button>
      <input
        ref={input}
        type="file"
        accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
        hidden
        onChange={(event) => {
          const file = event.target.files?.[0];
          event.target.value = "";
          if (file) onImport(file);
        }}
      />
    </>
  );
}

/** Kết quả nhập file: số dòng cập nhật / không đổi / lỗi và danh sách lỗi theo dòng. */
export function ProductImportResultModal({ result, onClose }: { result: ProductImportResult; onClose: () => void }) {
  return (
    <AdminModal
      title="Kết quả nhập file Excel"
      onClose={onClose}
      wide
      footer={
        <button type="button" className={adminPrimaryButtonClassName} onClick={onClose}>
          Đóng
        </button>
      }
    >
      <p>
        Đã đọc <strong>{result.total}</strong> dòng: cập nhật <strong>{result.updated}</strong>, không thay đổi{" "}
        {result.unchanged}, lỗi <strong className={result.failed ? "text-[#d63638]" : ""}>{result.failed}</strong>.
      </p>
      <p className="text-[12px] text-[#646970]">
        File chỉ cập nhật Giá bán, Giá gốc (ô 0 = bỏ giá gạch ngang), Tồn kho, Giá vốn của SKU đã có; không tạo sản phẩm
        mới. Đổi tồn kho được ghi vào nhật ký kho.
      </p>
      {result.errors.length > 0 && (
        <div className="max-h-72 overflow-y-auto border border-[#dcdcde]">
          <table className="w-full text-left text-[12px]">
            <thead className="sticky top-0 bg-[#f6f7f7]">
              <tr>
                <th className="px-2 py-1.5 font-semibold">Dòng</th>
                <th className="px-2 py-1.5 font-semibold">SKU</th>
                <th className="px-2 py-1.5 font-semibold">Lỗi</th>
              </tr>
            </thead>
            <tbody>
              {result.errors.map((error, index) => (
                <tr key={`${error.row}-${index}`} className="border-t border-[#f0f0f1]">
                  <td className="px-2 py-1">{error.row}</td>
                  <td className="px-2 py-1 font-mono">{error.sku ?? "—"}</td>
                  <td className="px-2 py-1">{error.message}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {result.failed > result.errors.length && (
        <p className="text-[12px] text-[#646970]">Chỉ hiện {result.errors.length} lỗi đầu tiên.</p>
      )}
    </AdminModal>
  );
}
