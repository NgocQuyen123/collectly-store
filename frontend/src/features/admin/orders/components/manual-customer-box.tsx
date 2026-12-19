"use client";

import { AdminBadge } from "../../components/admin-badge";
import { AdminField } from "../../components/admin-field";
import { adminFieldClassName, adminRowActionClassName } from "../../components/form-styles";
import { MetaBox } from "../../components/meta-box";
import { useCustomerSearch } from "../hooks/useCustomerSearch";
import type { NewCustomerDraft } from "../manual-order-model";
import type { ManualCustomer } from "../types";

/** Chọn khách có sẵn (tìm theo tên / SĐT / email) hoặc nhập khách mới (hệ thống tự tạo hồ sơ). */
export function ManualCustomerBox({
  customer,
  newCustomer,
  onSelect,
  onNewCustomer,
}: {
  customer: ManualCustomer | null;
  newCustomer: NewCustomerDraft;
  onSelect: (customer: ManualCustomer | null) => void;
  onNewCustomer: (patch: Partial<NewCustomerDraft>) => void;
}) {
  const search = useCustomerSearch();

  if (customer)
    return (
      <MetaBox title="Khách hàng">
        <div className="flex items-start justify-between gap-3 text-[13px]">
          <div>
            <div className="font-semibold">{customer.name}</div>
            <div className="text-[#50575e]">{[customer.phone, customer.email].filter(Boolean).join(" · ") || "—"}</div>
            {customer.locked && (
              <div className="mt-1">
                <AdminBadge tone="red">Tài khoản đang bị khoá</AdminBadge>
              </div>
            )}
          </div>
          <button type="button" className={adminRowActionClassName} onClick={() => onSelect(null)}>
            Đổi khách
          </button>
        </div>
      </MetaBox>
    );

  return (
    <MetaBox title="Khách hàng">
      <div className="space-y-3 text-[13px]">
        <AdminField label="Tìm khách có sẵn" hint="Tên, số điện thoại hoặc email (từ 2 ký tự)">
          <input
            className={adminFieldClassName}
            value={search.text}
            placeholder="VD: 0901234567"
            onChange={(event) => search.setText(event.target.value)}
          />
        </AdminField>
        {search.loading && <p className="text-[#646970]">Đang tìm…</p>}
        {search.error && <p className="text-[#d63638]">{search.error}</p>}
        {search.results.length > 0 && (
          <ul className="max-h-56 divide-y divide-[#f0f0f1] overflow-y-auto border border-[#dcdcde]">
            {search.results.map((item) => (
              <li key={item._id}>
                <button
                  type="button"
                  className="flex w-full cursor-pointer items-center justify-between gap-2 px-3 py-2 text-left hover:bg-[#f6f7f7]"
                  onClick={() => onSelect(item)}
                >
                  <span>
                    <span className="block font-medium">{item.name}</span>
                    <span className="block text-[12px] text-[#646970]">
                      {[item.phone, item.email].filter(Boolean).join(" · ") || "—"}
                    </span>
                  </span>
                  {item.locked && <AdminBadge tone="red">Bị khoá</AdminBadge>}
                </button>
              </li>
            ))}
          </ul>
        )}
        {search.searched && search.results.length === 0 && (
          <p className="text-[#646970]">Không tìm thấy — nhập thông tin khách mới bên dưới.</p>
        )}
        <div className="border-t border-[#f0f0f1] pt-3">
          <p className="mb-2 font-semibold text-[#1d2327]">Hoặc khách mới</p>
          <div className="grid gap-3 sm:grid-cols-3">
            <AdminField label="Họ tên">
              <input
                className={adminFieldClassName}
                maxLength={120}
                value={newCustomer.name}
                onChange={(event) => onNewCustomer({ name: event.target.value })}
              />
            </AdminField>
            <AdminField label="Số điện thoại">
              <input
                className={adminFieldClassName}
                inputMode="tel"
                maxLength={20}
                value={newCustomer.phone}
                onChange={(event) => onNewCustomer({ phone: event.target.value })}
              />
            </AdminField>
            <AdminField label="Email (không bắt buộc)">
              <input
                className={adminFieldClassName}
                type="email"
                maxLength={200}
                value={newCustomer.email}
                onChange={(event) => onNewCustomer({ email: event.target.value })}
              />
            </AdminField>
          </div>
          <p className="mt-2 text-[12px] text-[#646970]">
            Trùng SĐT / email với khách đã có thì đơn được gắn vào tài khoản đó. Khách mới muốn đăng nhập thì dùng
            &quot;Quên mật khẩu&quot;.
          </p>
        </div>
      </div>
    </MetaBox>
  );
}
