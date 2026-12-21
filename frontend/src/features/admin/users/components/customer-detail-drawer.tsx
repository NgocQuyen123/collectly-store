"use client";

import Link from "next/link";
import { formatAddress } from "@/features/users/types";
import { formatDate, formatDateTime, money } from "@/lib/format";
import { useApiQuery } from "@/lib/use-api-query";
import { AdminBadge } from "../../components/admin-badge";
import { MetaBox } from "../../components/meta-box";
import { SlideOver } from "../../components/slide-over";
import { getAdminOrders } from "../../orders/api";
import { ORDER_STATUS_TEXT, ORDER_STATUS_TONE } from "../../orders/order-labels";
import { getUser } from "../api";
import type { AdminUser } from "../types";
import { adminOrderPath } from "../../orders/api";

type Props = { user: AdminUser; busy: boolean; onClose: () => void; onLock: () => void; onUnlock: () => void };

/** Hồ sơ khách: liên hệ, địa chỉ, trạng thái tài khoản, đơn gần đây. */
export function CustomerDetailDrawer({ user, busy, onClose, onLock, onUnlock }: Props) {
  const detail = useApiQuery(`admin-user:${user._id}:${user.status}`, () => getUser(user._id));
  const orders = useApiQuery(`admin-user-orders:${user._id}`, () => getAdminOrders({ userId: user._id }, 1, 10));
  const profile = detail.data ?? user;

  return (
    <SlideOver title={profile.name} subtitle={`Khách hàng từ ${formatDate(profile.createdAt)}`} onClose={onClose}>
      <div className="space-y-4 p-6 text-[13px]">
        <MetaBox
          title="Tài khoản"
          footer={
            profile.status === "active" ? (
              <button type="button" className="text-[13px] text-[#b32d2e] hover:underline" disabled={busy} onClick={onLock}>
                Khoá tài khoản
              </button>
            ) : (
              <button type="button" className="text-[13px] text-[#2271b1] hover:underline" disabled={busy} onClick={onUnlock}>
                Mở khoá tài khoản
              </button>
            )
          }
        >
          <dl className="grid grid-cols-[120px_1fr] gap-y-1">
            <dt className="text-[#646970]">Email</dt>
            <dd>
              {profile.email ?? "—"} {profile.emailVerified === false && <AdminBadge tone="yellow">Chưa xác thực</AdminBadge>}
            </dd>
            <dt className="text-[#646970]">Điện thoại</dt>
            <dd>{profile.phone || "—"}</dd>
            <dt className="text-[#646970]">Trạng thái</dt>
            <dd>
              {profile.status === "active" ? <AdminBadge tone="green">Hoạt động</AdminBadge> : <AdminBadge tone="red">Đã khoá</AdminBadge>}
              {profile.lockReason && <div className="mt-1 text-[#d63638]">Lý do: {profile.lockReason}</div>}
              {profile.lockedAt && <div className="text-[#646970]">Khoá lúc {formatDateTime(profile.lockedAt)}</div>}
            </dd>
          </dl>
        </MetaBox>
        <MetaBox title="Sổ địa chỉ">
          {profile.addresses?.length ? (
            <ul className="space-y-2">
              {profile.addresses.map((address) => (
                <li key={address._id}>
                  <strong>{address.receiver}</strong> · {address.phone} {address.isDefault && <AdminBadge tone="blue">Mặc định</AdminBadge>}
                  <div className="text-[#50575e]">{formatAddress(address)}</div>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-[#646970]">{detail.loading ? "Đang tải…" : "Chưa có địa chỉ."}</p>
          )}
        </MetaBox>
        <MetaBox title={`Đơn hàng gần đây${orders.data ? ` (${orders.data.total})` : ""}`}>
          {orders.error && <p className="text-[#d63638]">{orders.error}</p>}
          {orders.data?.data.length === 0 && <p className="text-[#646970]">Chưa có đơn hàng.</p>}
          <ul className="divide-y divide-[#f0f0f1]">
            {orders.data?.data.map((order) => (
              <li key={order._id} className="flex items-center justify-between gap-2 py-2">
                <Link href={adminOrderPath(order._id)} className="font-semibold text-[#2271b1] hover:underline">
                  {order.code ?? order._id.slice(-8)}
                </Link>
                <span className="text-[#646970]">{formatDate(order.createdAt)}</span>
                <span>{money.format(order.totalPrice)}</span>
                <AdminBadge tone={ORDER_STATUS_TONE[order.status]}>{ORDER_STATUS_TEXT[order.status]}</AdminBadge>
              </li>
            ))}
          </ul>
        </MetaBox>
      </div>
    </SlideOver>
  );
}
