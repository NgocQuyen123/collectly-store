"use client";

import { formatDateTime, money } from "@/lib/format";
import { useApiQuery } from "@/lib/use-api-query";
import { AdminBadge } from "../../components/admin-badge";
import { AdminModal } from "../../components/admin-modal";
import { getCouponStats } from "../api";
import type { Coupon } from "../types";

/** Thống kê sử dụng mã: số lượt, tổng tiền giảm, lượt gần đây. */
export function CouponStatsModal({ coupon, onClose }: { coupon: Coupon; onClose: () => void }) {
  const stats = useApiQuery(`coupon-stats:${coupon._id}`, () => getCouponStats(coupon._id));
  const data = stats.data;
  return (
    <AdminModal title={`Thống kê mã ${coupon.code}`} onClose={onClose}>
      {stats.error && <p className="text-[#d63638]">{stats.error}</p>}
      {!data ? (
        <p className="text-[#646970]">Đang tải…</p>
      ) : (
        <>
          <dl className="grid grid-cols-3 gap-3 text-center">
            <div className="border border-[#dcdcde] p-3">
              <dt className="text-[12px] text-[#646970]">Đã dùng</dt>
              <dd className="text-[20px] font-semibold">{data.used}</dd>
            </div>
            <div className="border border-[#dcdcde] p-3">
              <dt className="text-[12px] text-[#646970]">Đã hoàn lượt</dt>
              <dd className="text-[20px] font-semibold">{data.released}</dd>
            </div>
            <div className="border border-[#dcdcde] p-3">
              <dt className="text-[12px] text-[#646970]">Tổng tiền giảm</dt>
              <dd className="text-[16px] font-semibold">{money.format(data.totalDiscount)}</dd>
            </div>
          </dl>
          <h3 className="font-semibold">Lượt dùng gần đây</h3>
          {data.recent.length === 0 ? (
            <p className="text-[#646970]">Chưa có lượt dùng.</p>
          ) : (
            <ul className="divide-y divide-[#f0f0f1]">
              {data.recent.map((usage) => (
                <li key={usage._id} className="flex justify-between gap-2 py-1.5">
                  <span className="font-mono">{usage.orderCode ?? "—"}</span>
                  <span>{money.format(usage.discount)}</span>
                  <AdminBadge tone={usage.status === "active" ? "green" : "gray"}>{usage.status === "active" ? "Đã dùng" : "Đã hoàn lượt"}</AdminBadge>
                  <span className="text-[#646970]">{formatDateTime(usage.createdAt)}</span>
                </li>
              ))}
            </ul>
          )}
          <p className="text-[12px] text-[#646970]">Đơn bị huỷ / hết hạn sẽ được hoàn lại lượt dùng mã.</p>
        </>
      )}
    </AdminModal>
  );
}
