import { AdminToolbar } from "../../components/admin-toolbar";
import { adminFieldClassName } from "../../components/form-styles";
import { CHANNEL_TEXT, type AdminOrdersFilters, type OrderChannel } from "../types";

type Props = { filters: AdminOrdersFilters; onChange: (patch: Partial<AdminOrdersFilters>) => void };

export function OrderFilters({ filters, onChange }: Props) {
  const select = `${adminFieldClassName} w-auto!`;
  return (
    <AdminToolbar
      search={filters.search}
      onSearch={(search) => onChange({ search })}
      placeholder="Mã đơn, tên, SĐT, mã vận đơn…"
      filters={
        <>
          <select
            className={select}
            value={filters.paymentMethod}
            onChange={(event) => onChange({ paymentMethod: event.target.value })}
          >
            <option value="">Mọi phương thức</option>
            <option value="bank">Chuyển khoản</option>
            <option value="cod">COD</option>
          </select>
          <select
            className={select}
            value={filters.paymentStatus}
            onChange={(event) => onChange({ paymentStatus: event.target.value })}
          >
            <option value="">Mọi trạng thái thanh toán</option>
            <option value="pending">Chưa thanh toán</option>
            <option value="paid">Đã thanh toán</option>
            <option value="expired">Hết hạn</option>
          </select>
          <select
            className={select}
            value={filters.channel}
            onChange={(event) => onChange({ channel: event.target.value })}
            aria-label="Kênh bán"
          >
            <option value="">Mọi kênh bán</option>
            {(Object.keys(CHANNEL_TEXT) as OrderChannel[]).map((channel) => (
              <option key={channel} value={channel}>
                {CHANNEL_TEXT[channel]}
              </option>
            ))}
          </select>
          <input
            className={select}
            type="date"
            aria-label="Từ ngày"
            value={filters.from}
            onChange={(event) => onChange({ from: event.target.value })}
          />
          <input
            className={select}
            type="date"
            aria-label="Đến ngày"
            value={filters.to}
            onChange={(event) => onChange({ to: event.target.value })}
          />
          <label className="flex items-center gap-1 text-[13px]">
            <input
              type="checkbox"
              checked={filters.manualReview === "true"}
              onChange={(event) => onChange({ manualReview: event.target.checked ? "true" : "" })}
            />
            Cần đối soát
          </label>
        </>
      }
    />
  );
}
