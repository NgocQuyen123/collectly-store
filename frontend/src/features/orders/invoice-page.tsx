"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { ErrorMessage, InfoMessage, LoadingMessage } from "@/components/feedback";
import { InvoiceSheet } from "@/components/invoice-sheet";
import { useMyOrder } from "./hooks/useMyOrder";
import { canInvoice } from "./types";

/** Hóa đơn của một đơn hàng của tôi. */
export function InvoicePage() {
  const { id } = useParams<{ id: string }>();
  const { data: order, error } = useMyOrder(id);

  if (error) return <ErrorMessage>{error}</ErrorMessage>;
  if (!order) return <LoadingMessage label="Đang tải hóa đơn…" />;

  return (
    <div className="stack">
      <Link className="text-link small" href={`/tai-khoan/don-hang/${order._id}`}>
        ‹ Quay lại đơn hàng
      </Link>
      {canInvoice(order) ? (
        <InvoiceSheet invoice={order} />
      ) : (
        <InfoMessage>Hóa đơn chỉ có khi đơn hàng đã được thanh toán.</InfoMessage>
      )}
    </div>
  );
}
