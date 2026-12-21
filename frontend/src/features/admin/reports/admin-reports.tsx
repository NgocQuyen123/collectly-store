"use client";

import { money } from "@/lib/format";
import { AdminAlert } from "../components/admin-alert";
import { AdminField } from "../components/admin-field";
import { AdminPageHeader } from "../components/admin-page-header";
import { AdminTable, Td } from "../components/admin-table";
import { adminFieldClassName, adminPrimaryButtonClassName } from "../components/form-styles";
import { MetaBox } from "../components/meta-box";
import { useReports } from "./hooks/useReports";
import { ReportPreviewModal } from "./components/report-preview-modal";
import { EXPORT_TYPES, type ExportType } from "./types";

/** Xuất báo cáo CSV (mở được bằng Excel) và thống kê miễn phí vận chuyển. */
export function AdminReports() {
  const reports = useReports();
  const stats = reports.freeShipping.data;
  return (
    <div className="w-full space-y-5">
      <AdminPageHeader
        title="Báo cáo"
        description="Xem trước báo cáo theo khoảng thời gian (tối đa 366 ngày), rồi tải file Excel (CSV) hoặc in / lưu PDF."
      />
      {reports.action.notice && (
        <AdminAlert tone={reports.action.notice.tone} onDismiss={reports.action.clear}>
          {reports.action.notice.text}
        </AdminAlert>
      )}
      <MetaBox title="Khoảng thời gian">
        <div className="grid gap-3 sm:grid-cols-4">
          <AdminField label="Từ ngày">
            <input
              className={adminFieldClassName}
              type="date"
              value={reports.from}
              onChange={(event) => reports.setFrom(event.target.value)}
            />
          </AdminField>
          <AdminField label="Đến ngày">
            <input
              className={adminFieldClassName}
              type="date"
              value={reports.to}
              onChange={(event) => reports.setTo(event.target.value)}
            />
          </AdminField>
          <AdminField label="Loại báo cáo">
            <select
              className={adminFieldClassName}
              value={reports.type}
              onChange={(event) => reports.setType(event.target.value as ExportType)}
            >
              {EXPORT_TYPES.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </AdminField>
          <div className="flex items-end">
            <button
              type="button"
              className={adminPrimaryButtonClassName}
              disabled={reports.action.busy}
              onClick={() => void reports.openPreview()}
            >
              {reports.action.busy ? "Đang tải…" : "Xem trước & xuất"}
            </button>
          </div>
        </div>
      </MetaBox>

      {reports.preview && (
        <ReportPreviewModal
          preview={reports.preview}
          title={EXPORT_TYPES.find((option) => option.value === reports.type)?.label ?? "Báo cáo"}
          period={`${reports.from} → ${reports.to}`}
          busy={reports.action.busy}
          onDownload={() => void reports.download().then(reports.closePreview)}
          onClose={reports.closePreview}
        />
      )}

      <h2 className="text-[16px] font-semibold">Miễn phí vận chuyển trong kỳ</h2>
      {reports.freeShipping.error && <AdminAlert>{reports.freeShipping.error}</AdminAlert>}
      {stats && (
        <p className="text-[13px]">
          {stats.orders} đơn được giảm phí ship · tổng giảm {money.format(stats.discount)}
        </p>
      )}
      <AdminTable
        loading={reports.freeShipping.loading}
        rowCount={stats?.byRule.length ?? 0}
        empty="Không có đơn nào được miễn phí vận chuyển trong kỳ."
        columns={[
          { label: "Quy tắc" },
          { label: "Số đơn", className: "text-right" },
          { label: "Tổng phí ship được giảm", className: "text-right" },
          { label: "Doanh thu các đơn", className: "text-right" },
        ]}
      >
        {stats?.byRule.map((rule) => (
          <tr key={rule.ruleId ?? rule.ruleName}>
            <Td>{rule.ruleName ?? "—"}</Td>
            <Td className="text-right">{rule.orders}</Td>
            <Td className="text-right">{money.format(rule.discount)}</Td>
            <Td className="text-right">{money.format(rule.revenue)}</Td>
          </tr>
        ))}
      </AdminTable>
    </div>
  );
}
