"use client";

import Link from "next/link";
import { AdminAlert } from "../components/admin-alert";
import { adminPrimaryButtonClassName } from "../components/form-styles";
import { AccountsTable } from "./components/accounts-table";
import { AccountsToolbar } from "./components/accounts-toolbar";
import { BulkActionsBar } from "./components/bulk-actions-bar";
import { useAdminAccounts } from "./hooks/useAdminAccounts";

/** Màn danh sách tài khoản: ghép hook `useAdminAccounts` với toolbar, thanh thao tác và bảng. */
export function AdminAccounts() {
  const state = useAdminAccounts();
  const { selection } = state;

  return (
    <div className="w-full">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3 border-b border-[#c3c4c7] pb-4">
        <div>
          <h1 className="text-[23px] font-normal">Tài khoản</h1>
          <p className="mt-1 text-[13px] text-[#50575e]">Danh sách tài khoản cửa hàng.</p>
        </div>
        <Link className={adminPrimaryButtonClassName} href="/admin/accounts/new">
          Thêm tài khoản
        </Link>
      </div>

      {state.error && <AdminAlert>{state.error}</AdminAlert>}
      {state.notice && <AdminAlert tone="success">{state.notice}</AdminAlert>}

      <AccountsToolbar
        totalCount={state.accounts.length}
        roleFilter={state.roleFilter}
        search={state.search}
        onRoleFilterChange={state.setRoleFilter}
        onSearchChange={state.setSearch}
      />

      <BulkActionsBar
        selectedCount={selection.selectedIds.length}
        busy={state.busy}
        onApply={() => void state.bulkDelete()}
        onClear={selection.clear}
      />

      <AccountsTable
        accounts={state.filteredAccounts}
        hasAnyAccount={state.accounts.length > 0}
        loading={state.loading}
        busy={state.busy}
        currentAccountId={state.currentAccountId}
        selectedIds={selection.selectedIds}
        allVisibleSelected={selection.allVisibleSelected}
        selectableCount={state.selectableCount}
        roleDrafts={state.roleDrafts}
        savingRoleId={state.savingRoleId}
        onToggle={selection.toggle}
        onToggleVisible={selection.toggleVisible}
        onRoleDraftChange={state.setRoleDraft}
        onRoleSave={(account) => void state.saveRole(account)}
      />
    </div>
  );
}
