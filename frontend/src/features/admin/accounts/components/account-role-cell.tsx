import type { AdminAccount } from "../../api";
import { roleOptions, type AccountRole } from "../account-roles";

type AccountRoleCellProps = {
  account: AdminAccount;
  draftRole: AccountRole;
  locked: boolean;
  saving: boolean;
  onDraftChange: (role: AccountRole) => void;
  onSave: () => void;
};

/** Ô chọn vai trò; chỉ hiện nút "Lưu" khi vai trò nháp khác vai trò hiện tại. */
export function AccountRoleCell({ account, draftRole, locked, saving, onDraftChange, onSave }: AccountRoleCellProps) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <select
        aria-label={`Vai trò của ${account.name}`}
        className="h-8 rounded-[2px] border border-[#8c8f94] bg-white px-2 text-[13px]"
        disabled={locked || saving}
        value={draftRole}
        onChange={(event) => onDraftChange(event.target.value as AccountRole)}
      >
        {roleOptions.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
      {!locked && draftRole !== account.role && (
        <button
          className="text-[12px] font-medium text-[#2271b1] hover:underline disabled:opacity-50"
          disabled={saving}
          onClick={onSave}
          type="button"
        >
          {saving ? "Đang lưu…" : "Lưu"}
        </button>
      )}
    </div>
  );
}
