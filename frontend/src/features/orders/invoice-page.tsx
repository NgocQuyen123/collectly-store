"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { ErrorMessage, InfoMessage, LoadingMessage } from "@/components/feedback";
import { InvoiceSheet } from "@/components/invoice-sheet";
import { getMyInvoice } from "@/features/invoices/api";
import { useApiQuery } from "@/lib/use-api-query";

/** Hóa đơn cửa hàng đã phát hành cho một đơn của tôi. */
export function InvoicePage() {
  const { id } = useParams<{ id: string }>();
  const { data, error } = useApiQuery(`my-invoice:${id}`, () => getMyInvoice(id));

  if (error) return <ErrorMessage>{error}</ErrorMessage>;
  if (!data) return <LoadingMessage label="Đang tải hóa đơn…" />;

  return (
    <div className="stack">
      <Link className="text-link small" href={`/tai-khoan/don-hang/${id}`}>
        ‹ Quay lại đơn hàng
      </Link>
      {data.invoice ? (
        <InvoiceSheet invoice={data.invoice} />
      ) : (
        <InfoMessage>Cửa hàng chưa phát hành hóa đơn cho đơn này.</InfoMessage>
      )}
    </div>
  );
}
