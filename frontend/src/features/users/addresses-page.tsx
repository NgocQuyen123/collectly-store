"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { EmptyState } from "@/components/empty-state";
import { ErrorMessage, LoadingMessage } from "@/components/feedback";
import { useConfirm } from "@/components/ui/use-confirm";
import { AddressFormModal } from "./components/address-form-modal";
import { useAddressBook } from "./hooks/useAddressBook";
import { formatAddress, type AddressInput } from "./types";

/** Sổ địa chỉ (UC07). `?add=1` / `?edit=<id>` + `&next=/dat-hang…`: mở form ngay và quay lại trang trước sau khi lưu. */
export function AddressesPage() {
  const book = useAddressBook();
  const { confirm, dialog } = useConfirm();
  const params = useSearchParams();
  const router = useRouter();
  const next = params.get("next");
  const returnTo = next?.startsWith("/") && !next.startsWith("//") ? next : null;
  const editId = params.get("edit");
  const editFromLink = editId ? book.addresses?.find((address) => address._id === editId) : undefined;
  const editing = book.editing ?? editFromLink ?? (params.get("add") === "1" ? "new" : null);
  const fromLink = !!params.get("add") || !!editId;

  const close = () => {
    book.stopEditing();
    if (fromLink) router.replace("/tai-khoan/dia-chi");
  };

  const save = async (input: AddressInput) => {
    await book.save(input);
    if (returnTo) router.push(returnTo);
    else if (fromLink) router.replace("/tai-khoan/dia-chi");
  };

  return (
    <div className="stack">
      {dialog}
      <div className="row-between">
        <h1>Sổ địa chỉ</h1>
        <button type="button" className="button button-primary button-small" onClick={book.startAdd}>
          + Thêm địa chỉ
        </button>
      </div>
      {book.loadError && <ErrorMessage>{book.loadError}</ErrorMessage>}
      {book.error && <ErrorMessage>{book.error}</ErrorMessage>}
      {!book.addresses && !book.loadError && <LoadingMessage />}
      {book.addresses?.length === 0 && (
        <EmptyState icon="📍" title="Chưa có địa chỉ" description="Thêm địa chỉ để đặt hàng nhanh hơn." />
      )}
      {book.addresses?.map((address) => (
        <article key={address._id} className={`address-card${address.isDefault ? " default" : ""}`}>
          <div className="row-between">
            <strong>
              {address.receiver} · {address.phone}
            </strong>
            {address.isDefault && <span className="badge badge-blue">Mặc định</span>}
          </div>
          <p className="muted">{formatAddress(address)}</p>
          <div className="row">
            <button type="button" className="text-link" onClick={() => book.startEdit(address)}>
              Sửa
            </button>
            {!address.isDefault && (
              <>
                <button type="button" className="text-link" onClick={() => void book.setDefault(address._id)}>
                  Đặt làm mặc định
                </button>
                <button
                  type="button"
                  className="text-link text-danger"
                  onClick={async () => {
                    const ok = await confirm({
                      title: "Xoá địa chỉ",
                      message: "Xoá địa chỉ này?",
                      confirmLabel: "Xoá",
                      danger: true,
                    });
                    if (ok) void book.remove(address._id);
                  }}
                >
                  Xoá
                </button>
              </>
            )}
          </div>
        </article>
      ))}
      {editing && <AddressFormModal initial={editing === "new" ? null : editing} onClose={close} onSubmit={save} />}
    </div>
  );
}
