import type { ReactNode } from "react";
import type { AdminAccount } from "../../api";
import { accountId, type AccountRole } from "../account-roles";
import { AccountRoleCell } from "./account-role-cell";

type AccountsTableProps = {
  accounts: AdminAccount[];
  hasAnyAccount: boolean;
  loading: boolean;
  busy: boolean;
  currentAccountId: string;
  selectedIds: string[];
  allVisibleSelected: boolean;
  selectableCount: number;
  roleDrafts: Record<string, AccountRole>;
  savingRoleId: string;
  onToggle: (id: string) => void;
  onToggleVisible: (checked: boolean) => void;
  onRoleDraftChange: (id: string, role: AccountRole) => void;
  onRoleSave: (account: AdminAccount) => void;
};

const COLUMN_COUNT = 6;

export function AccountsTable(props: AccountsTableProps) {
  const { accounts, hasAnyAccount, loading, allVisibleSelected, selectableCount, onToggleVisible } = props;

  return (
    <div className="overflow-x-auto border border-[#c3c4c7] bg-white">
      <table className="w-full border-collapse text-left text-[13px]">
        <thead className="bg-[#f6f7f7] text-[#1d2327]">
          <tr className="border-b border-[#c3c4c7]">
            <th className="w-10 px-3 py-3">
              <input
                aria-label="Chọn tất cả tài khoản đang hiển thị"
                checked={allVisibleSelected}
                className="size-4 accent-[#3858e9]"
                disabled={selectableCount === 0}
                type="checkbox"
                onChange={(event) => onToggleVisible(event.target.checked)}
              />
            </th>
            <th className="px-4 py-3 font-semibold">Tên</th>
            <th className="px-4 py-3 font-semibold">Tên đăng nhập</th>
            <th className="px-4 py-3 font-semibold">Email</th>
            <th className="px-4 py-3 font-semibold">Vai trò</th>
            <th className="px-4 py-3 font-semibold">Ngày tạo</th>
          </tr>
        </thead>
        <tbody>
          {loading ? (
            <MessageRow>Đang tải tài khoản…</MessageRow>
          ) : !hasAnyAccount ? (
            <MessageRow>Chưa có tài khoản nào.</MessageRow>
          ) : accounts.length === 0 ? (
            <MessageRow>Không tìm thấy tài khoản phù hợp.</MessageRow>
          ) : (
            accounts.map((account) => <AccountRow key={accountId(account)} account={account} {...props} />)
          )}
        </tbody>
      </table>
    </div>
  );
}

function MessageRow({ children }: { children: ReactNode }) {
  return (
    <tr>
      <td className="px-4 py-4 text-[#50575e]" colSpan={COLUMN_COUNT}>
        {children}
      </td>
    </tr>
  );
}

function AccountRow({
  account,
  busy,
  currentAccountId,
  selectedIds,
  roleDrafts,
  savingRoleId,
  onToggle,
  onRoleDraftChange,
  onRoleSave,
}: AccountsTableProps & { account: AdminAccount }) {
  const id = accountId(account);
  const isCurrentAccount = id === currentAccountId;

  return (
    <tr className="border-b border-[#dcdcde] last:border-0 hover:bg-[#f6f7f7]">
      <td className="px-3 py-3">
        <input
          aria-label={`Chọn tài khoản ${account.name}`}
          checked={selectedIds.includes(id)}
          className="size-4 accent-[#3858e9]"
          disabled={isCurrentAccount || busy}
          title={isCurrentAccount ? "Không thể chọn tài khoản đang đăng nhập" : undefined}
          type="checkbox"
          onChange={() => onToggle(id)}
        />
      </td>
      <td className="px-4 py-3 font-medium">{account.name}</td>
      <td className="px-4 py-3">{account.username || "—"}</td>
      <td className="px-4 py-3">{account.email || "—"}</td>
      <td className="px-4 py-3">
        <AccountRoleCell
          account={account}
          draftRole={roleDrafts[id] ?? account.role}
          locked={isCurrentAccount}
          saving={savingRoleId === id}
          onDraftChange={(role) => onRoleDraftChange(id, role)}
          onSave={() => onRoleSave(account)}
        />
      </td>
      <td className="px-4 py-3">{account.createdAt ? new Date(account.createdAt).toLocaleDateString("vi-VN") : "—"}</td>
    </tr>
  );
}
