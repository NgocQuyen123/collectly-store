"use client";

import { AdminAlert } from "../components/admin-alert";
import { AdminField } from "../components/admin-field";
import { AdminPageHeader } from "../components/admin-page-header";
import { adminFieldClassName, adminPrimaryButtonClassName } from "../components/form-styles";
import { usePaymentSettings } from "./hooks/usePaymentSettings";

const SECRET_STATUS = {
  database: "Đang dùng khoá đã lưu ở đây",
  env: "Đang dùng khoá trong file cấu hình máy chủ",
  none: "Chưa có khoá: webhook SePay sẽ bị từ chối",
} as const;

/** Tài khoản nhận tiền và khoá webhook SePay (chỉ admin). */
export function AdminPaymentSettings() {
  const form = usePaymentSettings();
  const { settings, value } = form;

  return (
    <div className="w-full text-[13px]">
      <AdminPageHeader title="Cấu hình SePay" description="Tài khoản nhận chuyển khoản và khoá xác thực webhook." />
      {form.error && <AdminAlert>{form.error}</AdminAlert>}
      {form.action.notice && (
        <AdminAlert tone={form.action.notice.tone} onDismiss={form.action.clear}>
          {form.action.notice.text}
        </AdminAlert>
      )}
      {!settings && !form.error && <p className="text-[#646970]">Đang tải…</p>}
      {settings && (
        <>
          <form
            className="space-y-4 border border-[#c3c4c7] bg-white p-5"
            onSubmit={(event) => {
              event.preventDefault();
              void form.save();
            }}
          >
            <div className="grid gap-4 md:grid-cols-2">
              <AdminField label="Ngân hàng *" hint="Mã ngân hàng theo SePay, ví dụ TPBank, MBBank, Vietcombank">
                <input
                  className={adminFieldClassName}
                  required
                  maxLength={50}
                  value={value.bankName}
                  onChange={(event) => form.set({ bankName: event.target.value })}
                />
              </AdminField>
              <AdminField label="Số tài khoản *" hint="Phải trùng tài khoản đã liên kết trên SePay">
                <input
                  className={adminFieldClassName}
                  required
                  maxLength={30}
                  value={value.bankAccount}
                  onChange={(event) => form.set({ bankAccount: event.target.value.replace(/\s/g, "") })}
                />
              </AdminField>
              <AdminField
                label="Khoá webhook (secret)"
                hint={`${SECRET_STATUS[settings.secretSource]} ${settings.secretHint}. Để trống nếu không đổi.`}
              >
                <input
                  className={adminFieldClassName}
                  type="password"
                  autoComplete="new-password"
                  maxLength={200}
                  value={value.webhookSecret}
                  onChange={(event) => form.set({ webhookSecret: event.target.value })}
                />
              </AdminField>
            </div>
            <button type="submit" className={adminPrimaryButtonClassName} disabled={form.action.busy}>
              {form.action.busy ? "Đang lưu…" : "Lưu cấu hình"}
            </button>
          </form>
          <div className="mt-4 border border-[#c3c4c7] bg-white p-5">
            <div className="font-semibold">URL webhook cần khai báo trên SePay</div>
            <code className="mt-2 block bg-[#f6f7f7] p-2">
              https://&lt;địa-chỉ-backend-công-khai&gt;{settings.webhookPath}
            </code>
            <p className="mt-2 text-[#646970]">
              Khi chạy ở máy cá nhân, địa chỉ công khai là địa chỉ ngrok trỏ tới cổng của backend. Trên SePay chọn xác
              thực bằng chữ ký HMAC với đúng khoá đã nhập ở trên.
            </p>
          </div>
        </>
      )}
    </div>
  );
}
