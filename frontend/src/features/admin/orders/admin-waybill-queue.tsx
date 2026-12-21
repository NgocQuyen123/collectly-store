"use client";

import Link from "next/link";
import { formatDateTime, money } from "@/lib/format";
import { AdminAlert } from "../components/admin-alert";
import { AdminPageHeader } from "../components/admin-page-header";
import { AdminTable, Td } from "../components/admin-table";
import { adminPrimaryButtonClassName, adminSecondaryButtonClassName } from "../components/form-styles";
import { adminOrderPath } from "./api";
import { useWaybillQueue } from "./hooks/useWaybillQueue";

/** Vận đơn chờ xuất: các đơn đã bấm "Tạo vận đơn", gom thành một file Excel để import lên ViettelPost. */
export function AdminWaybillQueue() {
  const queue = useWaybillQueue();
  const empty = queue.rows.length === 0;
  return (
    <div className="w-full">
      {queue.dialog}
      <AdminPageHeader
        title="Vận đơn chờ xuất"
        description="Đơn bấm “Tạo vận đơn” được gom vào đây. Tải file Excel, import lên ViettelPost, rồi bấm “Đã import” để làm trống danh sách."
        actions={
          <div className="flex gap-2">
            <button type="button" className={adminSecondaryButtonClassName} onClick={queue.reload}>
              Làm mới
            </button>
            <button
              type="button"
              className={adminPrimaryButtonClassName}
              disabled={empty || queue.action.busy}
              onClick={() => void queue.download()}
            >
              Tải file Excel ({queue.rows.length})
            </button>
            <button
              type="button"
              className={adminSecondaryButtonClassName}
              disabled={queue.pendingImport === 0 || queue.action.busy}
              title={queue.pendingImport === 0 ? "Tải file trước" : undefined}
              onClick={() => void queue.markImported()}
            >
              Đã import lên ViettelPost
            </button>
          </div>
        }
      />
      {queue.error && <AdminAlert>{queue.error}</AdminAlert>}
      {queue.action.notice && (
        <AdminAlert tone={queue.action.notice.tone} onDismiss={queue.action.clear}>
          {queue.action.notice.text}
        </AdminAlert>
      )}
      <AdminTable
        columns={[
          { label: "Mã đơn" },
          { label: "Người nhận" },
          { label: "Địa chỉ" },
          { label: "SL", className: "text-right" },
          { label: "Khối lượng", className: "text-right" },
          { label: "Thu hộ COD", className: "text-right" },
          { label: "Dịch vụ" },
          { label: "Thêm lúc" },
        ]}
        loading={queue.loading}
        empty="Chưa có vận đơn nào chờ xuất. Vào chi tiết đơn đã xác nhận và bấm “Tạo vận đơn”."
        rowCount={queue.rows.length}
      >
        {queue.rows.map((row) => (
          <tr key={row._id} className="border-b border-[#f0f0f1] last:border-0">
            <Td>
              <Link className="text-[#2271b1] hover:underline" href={adminOrderPath(row._id)}>
                #{row.code ?? row._id.slice(-6)}
              </Link>
            </Td>
            <Td>
              <div>{row.receiver}</div>
              <div className="text-[12px] text-[#646970]">{row.phone}</div>
            </Td>
            <Td className="max-w-[260px] text-[#50575e]">{row.address}</Td>
            <Td className="text-right">{row.itemCount}</Td>
            <Td className="text-right">{row.weight} g</Td>
            <Td className="text-right">{money.format(row.codAmount)}</Td>
            <Td>{row.serviceCode ?? "—"}</Td>
            <Td className="whitespace-nowrap text-[#50575e]">{row.queuedAt ? formatDateTime(row.queuedAt) : "—"}</Td>
          </tr>
        ))}
      </AdminTable>
    </div>
  );
}
