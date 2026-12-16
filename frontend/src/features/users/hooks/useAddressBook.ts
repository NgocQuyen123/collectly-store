"use client";

import { useState } from "react";
import { errorText } from "@/lib/api";
import { useApiQuery } from "@/lib/use-api-query";
import { addAddress, deleteAddress, getAddresses, setDefaultAddress, updateAddress } from "../api";
import type { AddressInput, UserAddress } from "../types";

/** Sổ địa chỉ (UC07): thêm, sửa, xoá, đặt mặc định. */
export function useAddressBook() {
  const list = useApiQuery("addresses", getAddresses);
  const [editing, setEditing] = useState<UserAddress | "new" | null>(null);
  const [error, setError] = useState("");

  const run = async (action: () => Promise<UserAddress[]>) => {
    setError("");
    try {
      list.setData(await action());
    } catch (cause) {
      setError(errorText(cause));
    }
  };

  return {
    addresses: list.data,
    loadError: list.error,
    error,
    editing,
    startAdd: () => setEditing("new"),
    startEdit: (address: UserAddress) => setEditing(address),
    stopEditing: () => setEditing(null),
    /** Ném lỗi lên form để hiển thị tại chỗ. */
    async save(input: AddressInput) {
      const target = editing;
      const updated =
        target && target !== "new" ? await updateAddress(target._id, input) : await addAddress(input);
      list.setData(updated);
      setEditing(null);
    },
    setDefault: (id: string) => run(() => setDefaultAddress(id)),
    remove: (id: string) => run(() => deleteAddress(id)),
  };
}
