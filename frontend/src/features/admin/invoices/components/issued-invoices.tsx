"use client";

import Link from "next/link";
import { formatInvoiceNumber } from "@/components/invoice-sheet";
import { formatDateTime, money } from "@/lib/format";
import { AdminAlert } from "../../components/admin-alert";
import { AdminBadge } from "../../components/admin-badge";
import { AdminTable, Td } from "../../components/admin-table";
import { AdminToolbar } from "../../components/admin-toolbar";
import { adminFieldClassName, adminRowActionClassName } from "../../components/form-styles";
import { Pagination } from "../../components/pagination";
import { useAdminList } from "../../hooks/useAdminList";
import { getInvoices } from "../api";
import { useInvoiceActions } from "../hooks/useInvoiceActions";

/** Sổ hóa đơn đã phát hành: tra cứu, lọc, gửi email. */
export function IssuedInvoices() {
  const list = useAdminList("invoices", { search: "", status: "", sent: "", from: "", to: "" }, getInvoices);
  const actions = useInvoiceActions(list.reload);
  const page = list.data;
  const { notice, busy } = actions.action;

  return (
    <>
      {list.error && <AdminAlert>{list.error}</AdminAlert>}
      {notice && (
        <AdminAlert tone={notice.tone} onDismiss={actions.action.clear}>
          {notice.text}
        </AdminAlert>
      )}
      <p className="mb-3 text-[13px] text-[#50575e]">
        Còn hiệu lực theo bộ lọc: <strong>{page?.summary.count ?? 0}</strong> hóa đơn, tổng{" "}
        <strong>{money.format(page?.summary.amount ?? 0)}</strong>
      </p>
      <AdminToolbar
        search={list.filters.search}
        onSearch={(search) => list.setFilter({ search })}
        placeholder="Số HĐ, mã đơn, khách…"
        filters={
          <>
            <select
              className={`${adminFieldClassName} !w-auto`}
              aria-label="Tình trạng"
              value={list.filters.status}
              onChange={(event) => list.setFilter({ status: event.target.value })}
            >
              <option value="">Mọi tình trạng</option>
              <option value="issued">Còn hiệu lực</option>
              <option value="cancelled">Đã huỷ</option>
            </select>
            <select
              className={`${adminFieldClassName} !w-auto`}
              aria-label="Gửi email"
              value={list.filters.sent}
              onChange={(event) => list.setFilter({ sent: event.target.value })}
            >
              <option value="">Đã gửi và chưa gửi</option>
              <option value="yes">Đã gửi email</option>
              <option value="no">Chưa gửi email</option>
            </select>
            <input
              className={`${adminFieldClassName} !w-auto`}
              type="date"
              aria-label="Phát hành từ ngày"
              value={list.filters.from}
              onChange={(event) => list.setFilter({ from: event.target.value })}
            />
            <input
              className={`${adminFieldClassName} !w-auto`}
              type="date"
              aria-label="Phát hành đến ngày"
              value={list.filters.to}
              onChange={(event) => list.setFilter({ to: event.target.value })}
            />
          </>
        }
      />
      <AdminTable
        loading={list.loading}
        rowCount={page?.data.length ?? 0}
        empty="Chưa có hóa đơn nào."
        minWidth={900}
        columns={[
          { label: "Số HĐ" },
          { label: "Ngày phát hành" },
          { label: "Khách hàng" },
          { label: "Đơn hàng" },
          { label: "Tổng", className: "text-right" },
          { label: "Tình trạng" },
          { label: "Email" },
        ]}
        footer={
          <Pagination
            page={list.page}
            pageSize={page?.limit ?? 20}
            total={page?.total ?? 0}
            unit="hóa đơn"
            onPageChange={list.setPage}
          />
        }
      >
        {page?.data.map((invoice) => (
          <tr key={invoice._id}>
            <Td>
              <Link
                className="font-semibold text-[#2271b1] hover:underline"
                href={`/admin/orders/invoice?invoice=${invoice._id}`}
              >
                {formatInvoiceNumber(invoice.number)}
              </Link>
            </Td>
            <Td className="whitespace-nowrap">{formatDateTime(invoice.issuedAt)}</Td>
            <Td>
              <div>{invoice.content.buyer.name}</div>
              <div className="text-[12px] text-[#646970]">{invoice.content.buyer.email}</div>
            </Td>
            <Td>
              <Link className="text-[#2271b1] hover:underline" href={`/admin/orders/detail?id=${invoice.orderId}`}>
                {invoice.content.orderCode}
              </Link>
            </Td>
            <Td className="text-right font-semibold">{money.format(invoice.content.totalPrice)}</Td>
            <Td>
              {invoice.status === "issued" ? (
                <AdminBadge tone="green">Còn hiệu lực</AdminBadge>
              ) : (
                <AdminBadge tone="red">Đã huỷ</AdminBadge>
              )}
            </Td>
            <Td className="text-[12px]">
              {invoice.sentAt ? `Đã gửi ${formatDateTime(invoice.sentAt)}` : "Chưa gửi"}
              {invoice.status === "issued" && (
                <div>
                  <button
                    type="button"
                    className={adminRowActionClassName}
                    disabled={busy}
                    onClick={() => void actions.send(invoice._id)}
                  >
                    {invoice.sentAt ? "Gửi lại" : "Gửi email"}
                  </button>
                </div>
              )}
            </Td>
          </tr>
        ))}
      </AdminTable>
    </>
  );
}
