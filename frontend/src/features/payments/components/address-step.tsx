import Link from "next/link";
import { formatAddress, type UserAddress } from "@/features/users/types";

type Props = { addresses: UserAddress[]; selected?: UserAddress; onSelect: (id: string) => void; returnTo: string };

/** Bước 1: chọn địa chỉ trong danh sách thả xuống, sửa hoặc thêm (mở sổ địa chỉ rồi quay lại thanh toán). */
export function AddressStep({ addresses, selected, onSelect, returnTo }: Props) {
  const addHref = `/tai-khoan/dia-chi?add=1&next=${encodeURIComponent(returnTo)}`;
  return (
    <section className="checkout-step">
      <div className="row-between">
        <h2>Giao hàng đến đâu?</h2>
        <Link className="text-link small" href={addHref}>
          + Thêm địa chỉ mới
        </Link>
      </div>
      {addresses.length === 0 ? (
        <Link className="button button-primary" href={addHref}>
          Thêm địa chỉ giao hàng
        </Link>
      ) : (
        <div className="stack">
          <select
            className="select"
            aria-label="Địa chỉ giao hàng"
            value={selected?._id ?? ""}
            onChange={(event) => onSelect(event.target.value)}
          >
            {addresses.map((address) => (
              <option key={address._id} value={address._id}>
                {address.receiver} · {address.phone} — {formatAddress(address)}
                {address.isDefault ? " (Mặc định)" : ""}
              </option>
            ))}
          </select>
          {selected && (
            <div className="row-between">
              <p className="muted small">
                {selected.receiver} · {selected.phone} · {formatAddress(selected)}
              </p>
              <Link
                className="text-link small"
                href={`/tai-khoan/dia-chi?edit=${selected._id}&next=${encodeURIComponent(returnTo)}`}
              >
                Sửa địa chỉ này
              </Link>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
