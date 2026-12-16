"use client";

import { useState } from "react";
import { formatDate, money } from "@/lib/format";
import { useApiQuery } from "@/lib/use-api-query";
import { AdminAlert } from "../components/admin-alert";
import { AdminBadge } from "../components/admin-badge";
import { AdminPageHeader } from "../components/admin-page-header";
import { AdminTable, Td } from "../components/admin-table";
import { adminPrimaryButtonClassName, adminRowActionClassName } from "../components/form-styles";
import { useAdminAction } from "../hooks/useAdminAction";
import { getCoupons, setCouponActive } from "./api";
import { CouponFormModal } from "./components/coupon-form-modal";
import { CouponStatsModal } from "./components/coupon-stats-modal";
import { couponState, describeDiscount } from "./coupon-model";
import type { Coupon } from "./types";

/** Mã giảm giá (UC35). */
export function AdminCoupons() {
  const query = useApiQuery("coupons", getCoupons);
  const action = useAdminAction();
  const [editing, setEditing] = useState<Coupon | "new" | null>(null);
  const [viewing, setViewing] = useState<Coupon | null>(null);
  const coupons = query.data ?? [];

  function toggle(coupon: Coupon) {
    void action.run(() => setCouponActive(coupon._id, !coupon.isActive), coupon.isActive ? `Đã tạm dừng mã ${coupon.code}.` : `Đã kích hoạt mã ${coupon.code}.`).then((result) => {
      if (result) query.reload();
    });
  }

  return (
    <div className="w-full">
      <AdminPageHeader
        title="Mã giảm giá"
        actions={
          <button type="button" className={adminPrimaryButtonClassName} onClick={() => setEditing("new")}>
            Thêm mã
          </button>
        }
      />
      {query.error && <AdminAlert>{query.error}</AdminAlert>}
      {action.notice && (
        <AdminAlert tone={action.notice.tone} onDismiss={action.clear}>
          {action.notice.text}
        </AdminAlert>
      )}
      <AdminTable
        loading={query.loading}
        rowCount={coupons.length}
        empty="Chưa có mã giảm giá."
        minWidth={900}
        columns={[{ label: "Mã" }, { label: "Giảm" }, { label: "Điều kiện" }, { label: "Đã dùng", className: "text-right" }, { label: "Thời gian" }, { label: "Trạng thái" }]}
      >
        {coupons.map((coupon) => {
          const state = couponState(coupon);
          return (
            <tr key={coupon._id}>
              <Td>
                <button type="button" className="font-mono font-semibold text-[#2271b1] hover:underline" onClick={() => setEditing(coupon)}>
                  {coupon.code}
                </button>
                {coupon.description && <div className="text-[12px] text-[#646970]">{coupon.description}</div>}
                <div className="flex gap-2">
                  <button type="button" className={adminRowActionClassName} onClick={() => setEditing(coupon)}>
                    Sửa
                  </button>
                  <span className="text-[#c3c4c7]">|</span>
                  <button type="button" className={adminRowActionClassName} onClick={() => setViewing(coupon)}>
                    Thống kê
                  </button>
                  <span className="text-[#c3c4c7]">|</span>
                  <button type="button" className={adminRowActionClassName} disabled={action.busy} onClick={() => toggle(coupon)}>
                    {coupon.isActive ? "Tạm dừng" : "Kích hoạt"}
                  </button>
                </div>
              </Td>
              <Td>{describeDiscount(coupon)}</Td>
              <Td className="text-[12px]">
                <div>Đơn từ {money.format(coupon.minOrderValue)}</div>
                <div>Mỗi khách {coupon.perUserLimit} lần</div>
              </Td>
              <Td className="text-right">
                {coupon.usedCount}
                {coupon.totalLimit ? ` / ${coupon.totalLimit}` : ""}
              </Td>
              <Td className="whitespace-nowrap text-[12px]">
                {coupon.startsAt ? formatDate(coupon.startsAt) : "—"} → {coupon.endsAt ? formatDate(coupon.endsAt) : "—"}
              </Td>
              <Td>
                <AdminBadge tone={state.tone}>{state.text}</AdminBadge>
              </Td>
            </tr>
          );
        })}
      </AdminTable>
      {editing && (
        <CouponFormModal
          coupon={editing === "new" ? null : editing}
          onClose={() => setEditing(null)}
          onSaved={(message) => {
            setEditing(null);
            action.setNotice({ tone: "success", text: message });
            query.reload();
          }}
        />
      )}
      {viewing && <CouponStatsModal coupon={viewing} onClose={() => setViewing(null)} />}
    </div>
  );
}
