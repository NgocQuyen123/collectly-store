import Link from "next/link";
import { formatAddress, type UserAddress } from "@/features/users/types";

type Props = { addresses: UserAddress[]; selected?: UserAddress; onSelect: (id: string) => void; returnTo: string };

/** Bước 1: chọn, sửa hoặc thêm địa chỉ giao hàng (sửa/thêm mở sổ địa chỉ rồi quay lại thanh toán). */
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
        <div className="choice-list" role="radiogroup" aria-label="Địa chỉ giao hàng">
          {addresses.map((address) => (
            <label key={address._id} className={`choice-card${selected?._id === address._id ? " selected" : ""}`}>
              <input
                type="radio"
                name="address"
                hidden
                checked={selected?._id === address._id}
                onChange={() => onSelect(address._id)}
              />
              <span className="choice-title">
                {address.receiver} · {address.phone} {address.isDefault && <span className="badge badge-blue">Mặc định</span>}
              </span>
              <span className="choice-sub">{formatAddress(address)}</span>
              {selected?._id === address._id && (
                <Link
                  className="text-link small"
                  href={`/tai-khoan/dia-chi?edit=${address._id}&next=${encodeURIComponent(returnTo)}`}
                >
                  Sửa địa chỉ này
                </Link>
              )}
            </label>
          ))}
        </div>
      )}
    </section>
  );
}
