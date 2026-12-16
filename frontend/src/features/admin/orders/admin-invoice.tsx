"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { InvoiceSheet } from "@/components/invoice-sheet";
import { canInvoice } from "@/features/orders/types";
import { useApiQuery } from "@/lib/use-api-query";
import { AdminAlert } from "../components/admin-alert";
import { getAdminOrder } from "./api";

/** In hóa đơn cho khách từ trang quản trị. */
export function AdminInvoice() {
  const id = useSearchParams().get("id") ?? "";
  const { data: order, error } = useApiQuery(id ? `admin-invoice:${id}` : null, () => getAdminOrder(id));

  return (
    <div className="w-full">
      <Link className="mb-3 inline-block text-[13px] text-[#2271b1] hover:underline" href="/admin/orders">
        ‹ Danh sách đơn hàng
      </Link>
      {error && <AdminAlert>{error}</AdminAlert>}
      {!id && <AdminAlert>Thiếu mã đơn hàng.</AdminAlert>}
      {id && !order && !error && <p className="text-[13px] text-[#646970]">Đang tải…</p>}
      {order &&
        (canInvoice(order) ? (
          <InvoiceSheet invoice={order} />
        ) : (
          <AdminAlert tone="warning">Đơn chưa thanh toán hoặc đã huỷ nên chưa có hóa đơn.</AdminAlert>
        ))}
    </div>
  );
}
