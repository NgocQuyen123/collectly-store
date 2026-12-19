"use client";

import Link from "next/link";
import { formatDateTime, money } from "@/lib/format";
import { AdminAlert } from "../../components/admin-alert";
import { AdminTable, Td } from "../../components/admin-table";
import { AdminToolbar } from "../../components/admin-toolbar";
import { adminSecondaryButtonClassName } from "../../components/form-styles";
import { Pagination } from "../../components/pagination";
import { useAdminList } from "../../hooks/useAdminList";
import { getPendingInvoices } from "../api";

/** Đơn đã thanh toán nhưng chưa phát hành hóa đơn. */
export function PendingInvoices() {
  const list = useAdminList("pending-invoices", { search: "" }, getPendingInvoices);
  const page = list.data;

  return (
    <>
      {list.error && <AdminAlert>{list.error}</AdminAlert>}
      <AdminToolbar
        search={list.filters.search}
        onSearch={(search) => list.setFilter({ search })}
        placeholder="Mã đơn, tên, SĐT…"
      />
      <AdminTable
        loading={list.loading}
        rowCount={page?.data.length ?? 0}
        empty="Không còn đơn nào chờ phát hành hóa đơn."
        minWidth={820}
        columns={[
          { label: "Đơn hàng" },
          { label: "Khách hàng" },
          { label: "Ngày đặt" },
          { label: "Tổng", className: "text-right" },
          { label: "Hóa đơn", className: "text-right" },
        ]}
        footer={
          <Pagination
            page={list.page}
            pageSize={page?.limit ?? 20}
            total={page?.total ?? 0}
            unit="đơn"
            onPageChange={list.setPage}
          />
        }
      >
        {page?.data.map((order) => (
          <tr key={order._id}>
            <Td>
              <Link
                className="font-semibold text-[#2271b1] hover:underline"
                href={`/admin/orders/detail?id=${order._id}`}
              >
                #{order.code ?? order._id.slice(-6)}
              </Link>
            </Td>
            <Td>
              <div>{order.shippingAddress.receiver}</div>
              <div className="text-[12px] text-[#646970]">{order.shippingAddress.phone}</div>
            </Td>
            <Td className="whitespace-nowrap">{formatDateTime(order.createdAt)}</Td>
            <Td className="text-right font-semibold">{money.format(order.totalPrice)}</Td>
            <Td className="text-right">
              <Link className={adminSecondaryButtonClassName} href={`/admin/orders/invoice?id=${order._id}`}>
                Xem và phát hành
              </Link>
            </Td>
          </tr>
        ))}
      </AdminTable>
    </>
  );
}
