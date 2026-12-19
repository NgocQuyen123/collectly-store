"use client";

import { useEffect, useState } from "react";
import { useApiQuery } from "@/lib/use-api-query";
import { getPaymentStatus, payExistingOrder } from "../api";
import type { PaymentStatus } from "../types";

const POLL_MS = 4000;

/** Màn hình chuyển khoản: lấy QR của đơn, đếm ngược hạn thanh toán, kiểm tra trạng thái định kỳ. */
export function usePaymentSession(orderId: string) {
  const query = useApiQuery(`pay:${orderId}`, () => payExistingOrder(orderId, "bank"));
  // Chỉ dùng dữ liệu của đúng đơn đang xem: mua đơn mới không được thừa hưởng kết quả "đã thanh toán" của đơn trước.
  const payment = query.data?.orderId === orderId ? query.data : undefined;
  const [polled, setPolled] = useState<{ code: string; status: PaymentStatus }>({ code: "", status: "pending" });
  const [now, setNow] = useState(() => Date.now());
  const code = payment?.code;
  const status: PaymentStatus = polled.code === code ? polled.status : "pending";
  const done = status === "paid" || status === "expired";

  useEffect(() => {
    if (!code || done) return;
    let active = true;
    const check = () =>
      getPaymentStatus(code)
        .then((result) => {
          if (active) setPolled({ code, status: result.status });
        })
        .catch(() => undefined);
    const poll = window.setInterval(check, POLL_MS);
    const tick = window.setInterval(() => setNow(Date.now()), 1000);
    return () => {
      active = false;
      window.clearInterval(poll);
      window.clearInterval(tick);
    };
  }, [code, done]);

  const expiresAt = payment?.expiresAt ? new Date(payment.expiresAt).getTime() : 0;
  const secondsLeft = expiresAt ? Math.max(0, Math.floor((expiresAt - now) / 1000)) : 0;
  return {
    payment,
    error: query.error,
    status: expiresAt && secondsLeft === 0 && status === "pending" ? "expired" : status,
    secondsLeft,
  };
}
