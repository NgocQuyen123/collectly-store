import type { AdminAccount } from "../api";

export type AccountRole = AdminAccount["role"];
export type AccountRoleFilter = "all" | AccountRole;

export const roleOptions: { value: AccountRole; label: string }[] = [
  { value: "customer", label: "Khách hàng" },
  { value: "admin", label: "Quản trị viên" },
];

/** Backend có thể trả `id` hoặc `_id`. */
export const accountId = (account: AdminAccount) => account.id ?? account._id ?? "";

export function matchesAccount(account: AdminAccount, roleFilter: AccountRoleFilter, query: string) {
  const matchesRole = roleFilter === "all" || account.role === roleFilter;
  const matchesSearch =
    !query ||
    [account.name, account.email, account.username].some((value) => value?.toLocaleLowerCase().includes(query));
  return matchesRole && matchesSearch;
}
