import { roleOptions, type AccountRoleFilter } from "../account-roles";

type AccountsToolbarProps = {
  totalCount: number;
  roleFilter: AccountRoleFilter;
  search: string;
  onRoleFilterChange: (value: AccountRoleFilter) => void;
  onSearchChange: (value: string) => void;
};

/** Bộ lọc vai trò và ô tìm kiếm phía trên bảng tài khoản. */
export function AccountsToolbar({
  totalCount,
  roleFilter,
  search,
  onRoleFilterChange,
  onSearchChange,
}: AccountsToolbarProps) {
  return (
    <div className="mb-3 flex flex-wrap items-center justify-between gap-3 text-[13px]">
      <span className="text-[#50575e]">Tất cả ({totalCount})</span>
      <div className="flex flex-wrap items-center gap-2">
        <label className="sr-only" htmlFor="account-role-filter">
          Lọc theo vai trò
        </label>
        <select
          className="h-9 rounded-[2px] border border-[#8c8f94] bg-white px-2 text-[13px] outline-none focus:border-[#2271b1]"
          id="account-role-filter"
          value={roleFilter}
          onChange={(event) => onRoleFilterChange(event.target.value as AccountRoleFilter)}
        >
          <option value="all">Tất cả vai trò</option>
          {roleOptions.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
        <form className="flex gap-1" onSubmit={(event) => event.preventDefault()} role="search">
          <label className="sr-only" htmlFor="account-search">
            Tìm tài khoản
          </label>
          <input
            className="h-9 w-56 rounded-[2px] border border-[#8c8f94] bg-white px-2 text-[13px] outline-none focus:border-[#2271b1] focus:shadow-[0_0_0_1px_#2271b1]"
            id="account-search"
            placeholder="Tìm tài khoản…"
            type="search"
            value={search}
            onChange={(event) => onSearchChange(event.target.value)}
          />
          <button
            className="rounded-[3px] border border-[#2271b1] bg-white px-3 text-[13px] text-[#2271b1] hover:bg-[#f0f6fc]"
            type="submit"
          >
            Tìm kiếm
          </button>
        </form>
      </div>
    </div>
  );
}
