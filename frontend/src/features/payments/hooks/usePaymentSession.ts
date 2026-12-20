"use client";

import { useEffect, useState } from "react";
import { getMyOrder } from "@/features/orders/api";
import { useRealtime } from "@/lib/realtime";
import { useApiQuery } from "@/lib/use-api-query";
import { getPaymentStatus, payExistingOrder } from "../api";
import type { PaymentResponse, PaymentStatus, PaymentStatusResult } from "../types";

const POLL_MS = 4000;

type PaymentView = Pick<PaymentResponse, "orderId" | "code" | "amount"> & Partial<PaymentResponse>;
type Polled = { code: string; result: PaymentStatusResult };

/** Màn hình chuyển khoản: lấy QR của đơn, đếm ngược hạn thanh toán, kiểm tra trạng thái định kỳ. */
export function usePaymentSession(orderId: string) {
  const query = useApiQuery(`pay:${orderId}`, () => payExistingOrder(orderId, "bank"));
  // Chỉ dùng dữ liệu của đúng đơn đang xem: mua đơn mới không được thừa hưởng kết quả "đã thanh toán" của đơn trước.
  const fetched = query.data?.orderId === orderId ? query.data : undefined;
  // Đơn không còn chờ thanh toán (đã trả xong, tải lại trang) thì server từ chối cấp QR → đọc đơn để vẫn báo đúng.
  const order = useApiQuery(query.error ? `pay-order:${orderId}` : null, () => getMyOrder(orderId));
  const paidOrder = order.data?._id === orderId && order.data.paymentStatus === "paid" ? order.data : undefined;
  const payment: PaymentView | undefined =
    fetched ?? (paidOrder ? { orderId, code: paidOrder.code ?? "", amount: paidOrder.totalPrice } : undefined);

  const [polled, setPolled] = useState<Polled>({ code: "", result: { status: "pending" } });
  const [now, setNow] = useState(() => Date.now());
  // Tăng khi server báo có thông báo mới (SSE) để kiểm tra ngay thay vì chờ chu kỳ polling.
  const [nudge, setNudge] = useState(0);
  useRealtime("notification", () => setNudge((value) => value + 1));

  const code = fetched?.code;
  const result = polled.code === code ? polled.result : { status: "pending" as PaymentStatus };
  const done = result.status === "paid" || result.status === "expired";

  useEffect(() => {
    if (!code || done) return;
    let active = true;
    const check = () =>
      getPaymentStatus(code)
        .then((next) => {
          if (active) setPolled({ code, result: next });
        })
        .catch(() => undefined);
    const first = window.setTimeout(check, nudge ? 0 : 1500);
    const poll = window.setInterval(check, POLL_MS);
    const tick = window.setInterval(() => setNow(Date.now()), 1000);
    return () => {
      active = false;
      window.clearTimeout(first);
      window.clearInterval(poll);
      window.clearInterval(tick);
    };
  }, [code, done, nudge]);

  const partialReceived = result.status === "partial" ? (result.received ?? 0) : 0;
  const { reload } = query;
  useEffect(() => {
    // Vừa nhận một phần tiền: lấy lại QR với đúng số tiền còn thiếu.
    if (partialReceived > 0) reload();
  }, [partialReceived, reload]);

  const expiresAt = fetched?.expiresAt ? new Date(fetched.expiresAt).getTime() : 0;
  const secondsLeft = expiresAt ? Math.max(0, Math.floor((expiresAt - now) / 1000)) : 0;
  const status: PaymentStatus = paidOrder
    ? "paid"
    : expiresAt && secondsLeft === 0 && result.status !== "paid"
      ? "expired"
      : result.status;
  const received = result.received ?? 0;
  return {
    payment,
    // Có đơn đã trả thì không coi lần cấp QR bị từ chối là lỗi.
    error: paidOrder ? null : query.error,
    status,
    secondsLeft,
    received,
    remaining: status === "partial" && result.total ? Math.max(0, result.total - received) : 0,
  };
}
