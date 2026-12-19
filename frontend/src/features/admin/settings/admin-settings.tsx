"use client";

import type { ReactNode } from "react";
import { AdminAlert } from "../components/admin-alert";
import { AdminField } from "../components/admin-field";
import { AdminPageHeader } from "../components/admin-page-header";
import { adminFieldClassName, adminPrimaryButtonClassName } from "../components/form-styles";
import { useStoreSettingsForm } from "./hooks/useStoreSettingsForm";

function Section({ title, description, children }: { title: string; description: string; children: ReactNode }) {
  return (
    <section className="grid gap-4 border-b border-[#f0f0f1] pb-5 last:border-b-0 last:pb-0 md:grid-cols-[260px_1fr]">
      <div>
        <h2 className="text-[14px] font-semibold text-[#1d2327]">{title}</h2>
        <p className="mt-1 text-[12px] text-[#646970]">{description}</p>
      </div>
      <div className="space-y-3">{children}</div>
    </section>
  );
}

function Toggle({ checked, onChange, label }: { checked: boolean; onChange: (value: boolean) => void; label: string }) {
  return (
    <label className="flex cursor-pointer items-start gap-2 text-[13px] text-[#1d2327]">
      <input
        type="checkbox"
        className="mt-0.5"
        checked={checked}
        onChange={(event) => onChange(event.target.checked)}
      />
      <span>{label}</span>
    </label>
  );
}

/** Cài đặt chung (chỉ admin): ngưỡng sắp hết hàng, giữ đơn chờ thanh toán, xác thực 2 bước cho nhân viên. */
export function AdminSettings() {
  const form = useStoreSettingsForm();
  const value = form.value;

  return (
    <div className="w-full">
      <AdminPageHeader
        title="Cài đặt chung"
        description="Áp dụng cho toàn cửa hàng, có hiệu lực trong khoảng 30 giây sau khi lưu."
      />
      {form.error && <AdminAlert>{form.error}</AdminAlert>}
      {form.action.notice && (
        <AdminAlert tone={form.action.notice.tone} onDismiss={form.action.clear}>
          {form.action.notice.text}
        </AdminAlert>
      )}
      {!value && !form.error && <p className="text-[13px] text-[#646970]">Đang tải…</p>}
      {value && (
        <form
          className="space-y-5 border border-[#c3c4c7] bg-white p-5 text-[13px]"
          onSubmit={(event) => {
            event.preventDefault();
            void form.save();
          }}
        >
          <Section
            title="Tồn kho"
            description="Biến thể còn ít hàng được đánh dấu trong Tồn kho và danh sách sản phẩm."
          >
            <AdminField label="Ngưỡng sắp hết hàng" hint="Tồn kho ≤ số này là sắp hết (0 = chỉ cảnh báo khi hết hẳn).">
              <input
                className={`${adminFieldClassName} max-w-[160px]`}
                type="number"
                min={0}
                max={1000}
                step={1}
                value={value.lowStockThreshold}
                onChange={(event) => form.set({ lowStockThreshold: event.target.value })}
              />
            </AdminField>
            <Toggle
              checked={value.lowStockAlert}
              onChange={(lowStockAlert) => form.set({ lowStockAlert })}
              label="Gửi thông báo cho nhân viên quản lý kho khi một phiên bản vừa chạm ngưỡng sắp hết hàng"
            />
          </Section>
          <Section
            title="Đơn hàng"
            description="Đơn chuyển khoản chưa thanh toán quá thời gian này sẽ tự huỷ và trả hàng về kho."
          >
            <AdminField
              label="Thời gian giữ đơn chờ thanh toán (phút)"
              hint="Từ 5 đến 1440 phút. Áp dụng cho đơn tạo sau khi lưu."
            >
              <input
                className={`${adminFieldClassName} max-w-[160px]`}
                type="number"
                min={5}
                max={1440}
                step={1}
                value={value.orderExpireMinutes}
                onChange={(event) => form.set({ orderExpireMinutes: event.target.value })}
              />
            </AdminField>
          </Section>
          <Section
            title="Bảo mật"
            description="Khi bật, admin và nhân viên đăng nhập bằng mật khẩu phải nhập thêm mã 6 số gửi tới email tài khoản."
          >
            <Toggle
              checked={value.staffTwoFactor}
              onChange={(staffTwoFactor) => form.set({ staffTwoFactor })}
              label="Bắt buộc xác thực 2 bước qua email cho tài khoản quản trị"
            />
            {value.staffTwoFactor && (
              <p className="text-[12px] text-[#996800]">
                Cần cấu hình gửi email (SMTP) hoạt động; email của từng nhân viên phải đúng, nếu không sẽ không đăng
                nhập được.
              </p>
            )}
          </Section>
          <button type="submit" className={adminPrimaryButtonClassName} disabled={form.action.busy}>
            {form.action.busy ? "Đang lưu…" : "Lưu cài đặt"}
          </button>
        </form>
      )}
    </div>
  );
}
