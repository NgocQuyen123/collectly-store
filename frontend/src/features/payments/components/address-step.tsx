"use client";

import Link from "next/link";
import { useRef } from "react";
import type { UserAddress } from "@/features/users/types";

type Props = { addresses: UserAddress[]; selected?: UserAddress; onSelect: (id: string) => void; returnTo: string };

/** Bước 1: chọn địa chỉ trong danh sách thả xuống, sửa hoặc thêm (mở sổ địa chỉ rồi quay lại thanh toán). */
export function AddressStep({ addresses, selected, onSelect, returnTo }: Props) {
  const addHref = `/tai-khoan/dia-chi?add=1&next=${encodeURIComponent(returnTo)}`;
  const dialog = useRef<HTMLDialogElement>(null);
  const editHref = (id: string) => `/tai-khoan/dia-chi?edit=${id}&next=${encodeURIComponent(returnTo)}`;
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
          <button className="checkout-address-trigger" type="button" onClick={() => dialog.current?.showModal()}>
            {selected ? <AddressSummary address={selected} /> : <span>Chọn địa chỉ giao hàng</span>}
            <span className="text-link">Thay đổi</span>
          </button>
          <dialog ref={dialog} className="checkout-address-dialog" aria-labelledby="checkout-address-title">
            <div className="row-between">
              <h2 id="checkout-address-title">Địa chỉ của tôi</h2>
              <button type="button" className="button button-secondary" onClick={() => dialog.current?.close()}>Đóng</button>
            </div>
            <ul className="checkout-address-list">
              {addresses.map((address) => (
                <li key={address._id}>
                  <button type="button" aria-pressed={selected?._id === address._id} onClick={() => {
                    onSelect(address._id);
                    dialog.current?.close();
                  }}>
                    <AddressSummary address={address} />
                    {selected?._id === address._id && <span className="badge badge-green">Đang chọn</span>}
                  </button>
                  <Link className="text-link small" href={editHref(address._id)}>Sửa</Link>
                </li>
              ))}
            </ul>
            <Link className="text-link" href={addHref}>Thêm địa chỉ mới</Link>
          </dialog>
        </div>
      )}
    </section>
  );
}

function AddressSummary({ address }: { address: UserAddress }) {
  return (
    <span className="checkout-address-summary">
      <strong>{address.receiver} · {address.phone}</strong>
      <span className="muted">{[address.detail, address.wardName, address.provinceName].filter(Boolean).join(", ")}</span>
      {address.isDefault && <span className="badge badge-blue">Mặc định</span>}
    </span>
  );
}
