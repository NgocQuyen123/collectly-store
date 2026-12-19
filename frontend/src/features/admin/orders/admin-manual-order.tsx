"use client";

import Link from "next/link";
import { AdminAlert } from "../components/admin-alert";
import { AdminField } from "../components/admin-field";
import { AdminPageHeader } from "../components/admin-page-header";
import { adminFieldClassName, adminSecondaryButtonClassName, adminTextareaClassName } from "../components/form-styles";
import { MetaBox } from "../components/meta-box";
import { AddressFields } from "./components/address-fields";
import { ManualCustomerBox } from "./components/manual-customer-box";
import { ManualOrderSummary } from "./components/manual-order-summary";
import { OrderLinesEditor } from "./components/order-lines-editor";
import { useManualOrderForm } from "./hooks/useManualOrderForm";
import { expectedStatus } from "./manual-order-model";
import { addressComplete } from "./order-form-model";
import { CHANNEL_TEXT, MANUAL_CHANNELS, type ManualChannel } from "./types";

function Check({
  checked,
  onChange,
  label,
  hint,
}: {
  checked: boolean;
  onChange: (value: boolean) => void;
  label: string;
  hint?: string;
}) {
  return (
    <label className="flex cursor-pointer items-start gap-2 text-[13px]">
      <input
        type="checkbox"
        className="mt-0.5"
        checked={checked}
        onChange={(event) => onChange(event.target.checked)}
      />
      <span>
        {label}
        {hint && <span className="block text-[12px] text-[#646970]">{hint}</span>}
      </span>
    </label>
  );
}

/** Tạo đơn thủ công cho khách gọi điện / nhắn Zalo / Facebook / mua tại cửa hàng (`/admin/orders/new`). */
export function AdminManualOrder() {
  const form = useManualOrderForm();
  const { draft, update } = form;
  const pickup = draft.deliveryMethod === "pickup";
  const missing = !draft.lines.length
    ? "Thêm sản phẩm để tính tiền."
    : !pickup && !addressComplete(draft.address)
      ? "Nhập đủ người nhận, SĐT, tỉnh, phường, số nhà để tính phí vận chuyển."
      : undefined;

  return (
    <div className="w-full text-[13px]">
      <AdminPageHeader
        title="Tạo đơn hàng"
        description="Đơn khách đặt qua điện thoại, Zalo, Facebook hoặc mua tại cửa hàng."
        actions={
          <Link href="/admin/orders" className={adminSecondaryButtonClassName}>
            ← Danh sách đơn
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
          <ManualCustomerBox
            customer={draft.customer}
            newCustomer={draft.newCustomer}
            onSelect={form.selectCustomer}
            onNewCustomer={(patch) => update({ newCustomer: { ...draft.newCustomer, ...patch } })}
          />
          <MetaBox title="Sản phẩm">
            <OrderLinesEditor
              lines={draft.lines}
              onAdd={form.addLine}
              onChange={form.setQuantity}
              onRemove={form.removeLine}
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
                    onChange={() => update({ deliveryMethod: method, handedOver: false })}
                  />
                  {method === "shipping" ? "Giao tận nơi (ViettelPost)" : "Nhận tại cửa hàng"}
                </label>
              ))}
            </div>
            {pickup ? (
              <div className="space-y-2">
                <p className="text-[#646970]">
                  Không tính phí vận chuyển, không tạo vận đơn. Liên hệ theo SĐT của khách.
                </p>
                <Check
                  checked={draft.handedOver}
                  onChange={(handedOver) => update({ handedOver, ...(handedOver ? { confirm: true } : {}) })}
                  label="Khách nhận hàng ngay tại quầy"
                  hint='Đơn chuyển thẳng sang "Đã giao" sau khi tạo (COD được ghi nhận đã thu tiền).'
                />
              </div>
            ) : (
              <AddressFields value={draft.address} onChange={form.setAddress} />
            )}
          </MetaBox>
        </div>
        <div className="space-y-4">
          <MetaBox title="Thanh toán">
            <div className="space-y-3">
              <AdminField label="Kênh bán">
                <select
                  className={adminFieldClassName}
                  value={draft.channel}
                  onChange={(event) => update({ channel: event.target.value as ManualChannel })}
                >
                  {MANUAL_CHANNELS.map((channel) => (
                    <option key={channel} value={channel}>
                      {CHANNEL_TEXT[channel]}
                    </option>
                  ))}
                </select>
              </AdminField>
              <AdminField label="Hình thức thanh toán">
                <select
                  className={adminFieldClassName}
                  value={draft.paymentMethod}
                  onChange={(event) => update({ paymentMethod: event.target.value as "cod" | "bank" })}
                >
                  <option value="cod">{pickup ? "Tiền mặt / COD" : "COD (thu khi giao)"}</option>
                  <option value="bank">Chuyển khoản</option>
                </select>
              </AdminField>
              <Check
                checked={draft.paid}
                onChange={(paid) => update({ paid })}
                label="Khách đã thanh toán"
                hint={
                  draft.paymentMethod === "bank"
                    ? "Đã nhận tiền chuyển khoản"
                    : "Đã thu tiền mặt (không thu hộ khi giao)"
                }
              />
              <Check
                checked={draft.confirm || draft.handedOver}
                onChange={(confirm) => update({ confirm })}
                label="Xác nhận đơn luôn"
                hint='Bỏ chọn để đơn nằm ở "Chờ xác nhận".'
              />
              <AdminField label="Giảm giá thêm (VND)">
                <input
                  className={adminFieldClassName}
                  type="number"
                  min={0}
                  step={1000}
                  placeholder="0"
                  value={draft.discount}
                  onChange={(event) => update({ discount: event.target.value })}
                />
              </AdminField>
              {!pickup && (
                <AdminField label="Phí vận chuyển (VND)" hint="Bỏ trống để hệ thống tự tính như khách đặt trên web.">
                  <input
                    className={adminFieldClassName}
                    type="number"
                    min={0}
                    step={1000}
                    placeholder="Tự tính"
                    value={draft.shippingFee}
                    onChange={(event) => update({ shippingFee: event.target.value })}
                  />
                </AdminField>
              )}
              <AdminField label="Ghi chú đơn">
                <textarea
                  className={adminTextareaClassName}
                  maxLength={500}
                  value={draft.note}
                  onChange={(event) => update({ note: event.target.value })}
                />
              </AdminField>
            </div>
          </MetaBox>
          <ManualOrderSummary
            quote={form.quote}
            loading={form.quoteLoading}
            error={form.quoteError}
            pickup={pickup}
            overridingFee={draft.shippingFee.trim() !== ""}
            expectedStatus={expectedStatus(draft)}
            busy={form.submitting}
            missing={missing}
            onSubmit={() => void form.submit()}
          />
        </div>
      </div>
    </div>
  );
}
