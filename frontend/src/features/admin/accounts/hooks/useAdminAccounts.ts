"use client";

import { useEffect, useMemo, useState } from "react";
import { getStoredUser } from "@/lib/auth-storage";
import { deleteAdminAccounts, getAdminAccounts, updateAdminAccountRole, type AdminAccount } from "../../api";
import { accountId, matchesAccount, type AccountRole, type AccountRoleFilter } from "../account-roles";
import { useAccountSelection } from "./useAccountSelection";

const errorMessage = (cause: unknown, fallback: string) => (cause instanceof Error ? cause.message : fallback);

/** Dữ liệu + thao tác của màn danh sách tài khoản admin. */
export function useAdminAccounts() {
  const [accounts, setAccounts] = useState<AdminAccount[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState<AccountRoleFilter>("all");
  // Đọc một lần khi khởi tạo; dùng để không cho admin tự xoá/hạ quyền chính mình.
  const [currentAccountId] = useState(() => getStoredUser()?.id ?? "");
  const [roleDrafts, setRoleDrafts] = useState<Record<string, AccountRole>>({});
  const [savingRoleId, setSavingRoleId] = useState("");

  const filteredAccounts = useMemo(() => {
    const query = search.trim().toLocaleLowerCase();
    return accounts.filter((account) => matchesAccount(account, roleFilter, query));
  }, [accounts, roleFilter, search]);
  const selectableIds = filteredAccounts.map(accountId).filter((id) => id && id !== currentAccountId);
  const selection = useAccountSelection(selectableIds);

  useEffect(() => {
    getAdminAccounts()
      .then(setAccounts)
      .catch((cause: unknown) => setError(errorMessage(cause, "Không tải được tài khoản.")))
      .finally(() => setLoading(false));
  }, []);

  function resetMessages() {
    setError("");
    setNotice("");
  }

  /** Xóa hàng loạt tài khoản đã chọn và tải lại bảng sau khi xác nhận. */
  async function bulkDelete() {
    const ids = selection.selectedIds;
    if (!ids.length) return;
    if (!window.confirm(`Bạn có chắc muốn xóa ${ids.length} tài khoản đã chọn?`)) return;

    setBusy(true);
    resetMessages();
    try {
      const result = await deleteAdminAccounts(ids);
      setAccounts(await getAdminAccounts());
      selection.clear();
      setNotice(`Đã xóa ${result.deletedCount} tài khoản.`);
    } catch (cause) {
      setError(errorMessage(cause, "Không thể xóa các tài khoản đã chọn."));
    } finally {
      setBusy(false);
    }
  }

  /** Lưu vai trò nháp của một tài khoản. */
  async function saveRole(account: AdminAccount) {
    const id = accountId(account);
    const role = roleDrafts[id] ?? account.role;
    if (role === account.role) return;

    setSavingRoleId(id);
    resetMessages();
    try {
      const updatedAccount = await updateAdminAccountRole(id, role);
      setAccounts((current) => current.map((item) => (accountId(item) === id ? { ...item, ...updatedAccount } : item)));
      setRoleDrafts((current) => {
        const next = { ...current };
        delete next[id];
        return next;
      });
      setNotice(`Đã cập nhật vai trò của ${account.name}.`);
    } catch (cause) {
      setError(errorMessage(cause, "Không thể cập nhật vai trò."));
    } finally {
      setSavingRoleId("");
    }
  }

  return {
    accounts,
    filteredAccounts,
    loading,
    busy,
    error,
    notice,
    search,
    setSearch,
    roleFilter,
    setRoleFilter,
    currentAccountId,
    selection,
    selectableCount: selectableIds.length,
    roleDrafts,
    setRoleDraft: (id: string, role: AccountRole) => setRoleDrafts((current) => ({ ...current, [id]: role })),
    savingRoleId,
    saveRole,
    bulkDelete,
  };
}
