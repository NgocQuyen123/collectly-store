"use client";

import { formatDateTime } from "@/lib/format";
import { AdminAlert } from "../components/admin-alert";
import { AdminField } from "../components/admin-field";
import { AdminPageHeader } from "../components/admin-page-header";
import { MetaBox } from "../components/meta-box";
import { adminFieldClassName, adminPrimaryButtonClassName, adminSecondaryButtonClassName } from "../components/form-styles";
import { FallbackFeesBox } from "./components/fallback-fees-box";
import { SenderBox } from "./components/sender-box";
import { useShippingSettings } from "./hooks/useShippingSettings";
import { PAYER_OPTIONS, SERVICE_OPTIONS } from "./types";

const TOKEN_SOURCE_TEXT = { database: "Đã lưu trong hệ thống", env: "Đang dùng token trong biến môi trường", none: "Chưa có token" };

/** Cấu hình ViettelPost (UC29, chỉ admin). */
export function AdminShippingSettings() {
  const { query, action, form, patch, token, setToken, inventories, test, save } = useShippingSettings();
  const settings = query.data;

  return (
    <div className="w-full">
      <AdminPageHeader title="Cấu hình ViettelPost" description="Token API, kho gửi hàng, dịch vụ mặc định và phí dự phòng." />
      {query.error && <AdminAlert>{query.error}</AdminAlert>}
      {action.notice && (
        <AdminAlert tone={action.notice.tone} onDismiss={action.clear}>
          {action.notice.text}
        </AdminAlert>
      )}
      {!form ? (
        <p className="text-[13px] text-[#646970]">{query.loading ? "Đang tải…" : ""}</p>
      ) : (
        <div className="grid gap-5 lg:grid-cols-12">
          <div className="space-y-5 lg:col-span-8">
            <MetaBox title="Kết nối API" bodyClassName="space-y-3 p-4 text-[13px]">
              <p>
                Trạng thái: <strong>{settings ? TOKEN_SOURCE_TEXT[settings.tokenSource] : "—"}</strong>
                {settings?.tokenHint && <span className="ml-2 font-mono text-[#646970]">{settings.tokenHint}</span>}
              </p>
              <AdminField label="Token mới" hint="Để trống nếu giữ token hiện tại. Token được mã hoá trước khi lưu.">
                <input
                  type="password"
                  autoComplete="off"
                  className={adminFieldClassName}
                  value={token}
                  onChange={(event) => setToken(event.target.value)}
                />
              </AdminField>
              <button type="button" className={adminSecondaryButtonClassName} disabled={action.busy} onClick={() => void test()}>
                Kiểm tra kết nối
              </button>
            </MetaBox>
            <SenderBox sender={form.sender} inventories={inventories} onChange={(sender) => patch({ sender })} />
          </div>
          <div className="space-y-5 lg:col-span-4">
            <MetaBox
              title="Lưu cấu hình"
              footer={
                <>
                  <span className="text-[12px] text-[#646970]">{settings?.updatedAt && `Cập nhật ${formatDateTime(settings.updatedAt)}`}</span>
                  <button type="button" className={adminPrimaryButtonClassName} disabled={action.busy} onClick={() => void save()}>
                    {action.busy ? "Đang lưu…" : "Lưu thay đổi"}
                  </button>
                </>
              }
              bodyClassName="space-y-3 p-4 text-[13px]"
            >
              <AdminField label="Dịch vụ mặc định">
                <select className={adminFieldClassName} value={form.defaultServiceCode} onChange={(event) => patch({ defaultServiceCode: event.target.value })}>
                  {SERVICE_OPTIONS.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </AdminField>
              <AdminField label="Hình thức thanh toán cước">
                <select className={adminFieldClassName} value={form.payer} onChange={(event) => patch({ payer: Number(event.target.value) })}>
                  {PAYER_OPTIONS.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </AdminField>
              <AdminField label="Khối lượng mặc định (g)" hint="Dùng khi sản phẩm chưa khai báo khối lượng.">
                <input
                  type="number"
                  min="1"
                  className={adminFieldClassName}
                  value={form.defaultWeight}
                  onChange={(event) => patch({ defaultWeight: Math.max(1, Math.round(Number(event.target.value))) })}
                />
              </AdminField>
            </MetaBox>
            <FallbackFeesBox fees={form.fallbackFees} onChange={(fallbackFees) => patch({ fallbackFees })} />
          </div>
        </div>
      )}
    </div>
  );
}
