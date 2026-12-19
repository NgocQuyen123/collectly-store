"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { canInvoice } from "@/features/orders/types";
import { useApiQuery } from "@/lib/use-api-query";
import { AdminAlert } from "../components/admin-alert";
import { AdminField } from "../components/admin-field";
import { AdminPageHeader } from "../components/admin-page-header";
import { adminFieldClassName, adminSecondaryButtonClassName, adminTextareaClassName } from "../components/form-styles";
import { MetaBox } from "../components/meta-box";
import { adminOrderPath, getAdminOrder } from "./api";
import { AddressFields } from "./components/address-fields";
import { OrderEditSummary } from "./components/order-edit-summary";
import { OrderLinesEditor } from "./components/order-lines-editor";
import { useOrderEditForm } from "./hooks/useOrderEditForm";
import { ORDER_STATUS_TEXT } from "./order-labels";
import { canEditOrder } from "./order-edit-model";
import type { AdminOrderDetail } from "./types";

/** Sửa đơn chưa "Đang giao" (`/admin/orders/edit?id=`): sản phẩm, người nhận / địa chỉ, giảm giá, phí ship. */
export function AdminOrderEdit() {
  const id = useSearchParams().get("id") ?? "";
  const query = useApiQuery(id ? `admin-order-edit:${id}` : null, () => getAdminOrder(id));
  const order = query.data;

  if (!id) return <AdminAlert>Thiếu mã đơn hàng.</AdminAlert>;
  if (query.error) return <AdminAlert>{query.error}</AdminAlert>;
  if (!order) return <p className="text-[13px] text-[#646970]">Đang tải…</p>;
  if (!canEditOrder(order))
    return (
      <div className="w-full text-[13px]">
        <AdminAlert>
          Đơn đang ở trạng thái &quot;{ORDER_STATUS_TEXT[order.status]}&quot; nên không sửa được (chỉ sửa trước khi giao
          cho đơn vị vận chuyển).
        </AdminAlert>
        <Link className="text-[#2271b1] hover:underline" href={adminOrderPath(order._id)}>
          ‹ Quay lại đơn hàng
        </Link>
      </div>
    );
  return <OrderEditContent key={`${order._id}:${order.updatedAt ?? ""}`} order={order} />;
}

function OrderEditContent({ order }: { order: AdminOrderDetail }) {
  const form = useOrderEditForm(order);
  const { draft, update } = form;
  const pickup = draft.deliveryMethod === "pickup";
  const paid = order.paymentStatus === "paid";

  return (
    <div className="w-full text-[13px]">
      <AdminPageHeader
        title={`Sửa đơn #${order.code ?? order._id.slice(-6)}`}
        description={`Trạng thái: ${ORDER_STATUS_TEXT[order.status]}. Sản phẩm cũ giữ giá lúc đặt, sản phẩm thêm mới lấy giá hiện tại.`}
        actions={
          <Link href={adminOrderPath(order._id)} className={adminSecondaryButtonClassName}>
            ← Chi tiết đơn
          </Link>
        }
      />
      {form.action.notice && (
        <AdminAlert tone={form.action.notice.tone} onDismiss={form.action.clear}>
          {form.action.notice.text}
        </AdminAlert>
      )}
      <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1fr)_360px]">
        <div className="space-y-4">
          <MetaBox title="Sản phẩm">
            <OrderLinesEditor
              lines={draft.lines}
              onAdd={form.addLine}
              onChange={form.setQuantity}
              onRemove={form.removeLine}
              priceNote="Tạm tính theo giá trên dòng; tổng chính xác ở cột bên phải."
            />
          </MetaBox>
          <MetaBox title="Nhận hàng">
            <div className="mb-3 flex flex-wrap gap-4">
              {(["shipping", "pickup"] as const).map((method) => (
                <label key={method} className="flex cursor-pointer items-center gap-2">
                  <input
                    type="radio"
                    name="delivery"
                    checked={draft.deliveryMethod === method}
                    onChange={() => update({ deliveryMethod: method })}
                  />
                  {method === "shipping" ? "Giao tận nơi (ViettelPost)" : "Nhận tại cửa hàng"}
                </label>
              ))}
            </div>
            <AddressFields value={draft.address} onChange={form.setAddress} contactOnly={pickup} />
          </MetaBox>
          <MetaBox title="Tiền & ghi chú">
            <div className="grid gap-3 sm:grid-cols-2">
              <AdminField
                label="Giảm giá (VND)"
                hint={order.couponCode ? `Đơn đang dùng mã ${order.couponCode}` : undefined}
              >
                <input
                  className={adminFieldClassName}
                  type="number"
                  min={0}
                  step={1000}
                  value={draft.discount}
                  onChange={(event) => update({ discount: event.target.value })}
                />
              </AdminField>
              {!pickup && (
                <AdminField
                  label="Phí vận chuyển (VND)"
                  hint="Bỏ trống = giữ phí cũ, hoặc tự tính lại khi đổi địa chỉ / sản phẩm."
                >
                  <input
                    className={adminFieldClassName}
                    type="number"
                    min={0}
                    step={1000}
                    placeholder={String(order.shippingFee ?? 0)}
                    value={draft.shippingFee}
                    onChange={(event) => update({ shippingFee: event.target.value })}
                  />
                </AdminField>
              )}
              <div className="sm:col-span-2">
                <AdminField label="Ghi chú của khách">
                  <textarea
                    className={adminTextareaClassName}
                    maxLength={500}
                    value={draft.note}
                    onChange={(event) => update({ note: event.target.value })}
                  />
                </AdminField>
              </div>
            </div>
          </MetaBox>
        </div>
        <OrderEditSummary
          preview={form.preview}
          loading={form.previewLoading}
          error={form.previewError}
          invalid={form.invalid}
          unchanged={form.unchanged}
          paid={paid}
          hasInvoice={canInvoice(order)}
          reason={draft.reason}
          onReason={(reason) => update({ reason })}
          saving={form.saving}
          onSave={() => void form.save()}
          onReset={form.reset}
        />
      </div>
    </div>
  );
}
