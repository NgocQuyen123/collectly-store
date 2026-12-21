"use client";

import { formatDateTime } from "@/lib/format";
import { AdminAlert } from "../components/admin-alert";
import { AdminBadge } from "../components/admin-badge";
import { AdminPageHeader } from "../components/admin-page-header";
import { AdminTable, Td } from "../components/admin-table";
import { AdminToolbar } from "../components/admin-toolbar";
import { adminFieldClassName } from "../components/form-styles";
import { Pagination } from "../components/pagination";
import { StatusTabs } from "../components/status-tabs";
import { useAdminList } from "../hooks/useAdminList";
import { getActivityLogs, MODULE_OPTIONS } from "./api";

const ROLE_TEXT: Record<string, string> = { admin: "Quản trị viên", staff: "Nhân viên" };

/** Nhật ký thao tác của quản trị viên / nhân viên (UC41, chỉ admin). */
export function AdminActivityLogs() {
  const list = useAdminList("activity-logs", { module: "", success: "", from: "", to: "" }, getActivityLogs);
  const page = list.data;

  return (
    <div className="w-full">
      <AdminPageHeader title="Nhật ký hoạt động" description="Mọi thao tác thay đổi dữ liệu trong trang quản trị đều được ghi lại." />
      {list.error && <AdminAlert>{list.error}</AdminAlert>}
      <StatusTabs
        tabs={[
          { value: "", label: "Tất cả" },
          { value: "true", label: "Thành công" },
          { value: "false", label: "Thất bại" },
        ]}
        value={list.filters.success}
        onChange={(success) => list.setFilter({ success })}
      />
      <AdminToolbar
        filters={
          <>
            <select className={`${adminFieldClassName} !w-auto`} aria-label="Phân hệ" value={list.filters.module} onChange={(event) => list.setFilter({ module: event.target.value })}>
              <option value="">Mọi phân hệ</option>
              {MODULE_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
            <input className={`${adminFieldClassName} !w-auto`} type="date" aria-label="Từ ngày" value={list.filters.from} onChange={(event) => list.setFilter({ from: event.target.value })} />
            <input className={`${adminFieldClassName} !w-auto`} type="date" aria-label="Đến ngày" value={list.filters.to} onChange={(event) => list.setFilter({ to: event.target.value })} />
          </>
        }
      />
      <AdminTable
        loading={list.loading}
        rowCount={page?.data.length ?? 0}
        empty="Chưa có hoạt động."
        minWidth={960}
        columns={[{ label: "Thời gian" }, { label: "Người thực hiện" }, { label: "Thao tác" }, { label: "Đối tượng" }, { label: "Kết quả" }, { label: "IP" }]}
        footer={<Pagination page={list.page} pageSize={page?.limit ?? 30} total={page?.total ?? 0} unit="hoạt động" onPageChange={list.setPage} />}
      >
        {page?.data.map((log) => (
          <tr key={log._id}>
            <Td className="whitespace-nowrap">{formatDateTime(log.createdAt)}</Td>
            <Td>
              {log.actorName ?? "—"}
              {log.actorRole && <div className="text-[12px] text-[#646970]">{ROLE_TEXT[log.actorRole] ?? log.actorRole}</div>}
            </Td>
            <Td>
              {log.action}
              <div className="font-mono text-[11px] text-[#646970]">
                {log.method} {log.path}
              </div>
            </Td>
            <Td className="font-mono text-[12px]">{log.targetId ?? "—"}</Td>
            <Td>
              {log.success ? <AdminBadge tone="green">Thành công</AdminBadge> : <AdminBadge tone="red">Thất bại{log.statusCode ? ` (${log.statusCode})` : ""}</AdminBadge>}
              {log.error && <div className="mt-1 max-w-[260px] text-[12px] text-[#d63638]">{log.error}</div>}
            </Td>
            <Td className="font-mono text-[12px]">{log.ip ?? "—"}</Td>
          </tr>
        ))}
      </AdminTable>
    </div>
  );
}
