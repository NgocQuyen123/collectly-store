"use client";

import Link from "next/link";
import { useEffect, useMemo, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { createAdminAccount, deleteAdminAccounts, getAdminAccounts, updateAdminAccountRole, type AdminAccount } from "./api";

const fieldClassName = "h-9 w-full rounded-[2px] border border-[#8c8f94] bg-white px-2 text-[13px] outline-none focus:border-[#2271b1] focus:shadow-[0_0_0_1px_#2271b1]";

/** Hiển thị danh sách tài khoản được backend trả về cho admin. */
export function AdminAccounts() {
  const [accounts, setAccounts] = useState<AdminAccount[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState<"all" | "customer" | "admin">("all");
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [currentAccountId, setCurrentAccountId] = useState("");
  const [roleDrafts, setRoleDrafts] = useState<Record<string, "customer" | "admin">>({});
  const [savingRoleId, setSavingRoleId] = useState("");

  const filteredAccounts = useMemo(() => {
    const query = search.trim().toLocaleLowerCase();
    return accounts.filter((account) => {
      const matchesRole = roleFilter === "all" || account.role === roleFilter;
      const matchesSearch = !query || [account.name, account.email, account.username]
        .some((value) => value?.toLocaleLowerCase().includes(query));
      return matchesRole && matchesSearch;
    });
  }, [accounts, roleFilter, search]);
  const selectableIds = filteredAccounts
    .map((account) => account.id ?? account._id ?? "")
    .filter((id) => id && id !== currentAccountId);
  const allVisibleSelected = selectableIds.length > 0 && selectableIds.every((id) => selectedIds.includes(id));

  /** Tải danh sách tài khoản khi mở trang. */
  useEffect(() => {
    const storedUser = localStorage.getItem("collectly-user");
    if (storedUser) {
      try {
        setCurrentAccountId((JSON.parse(storedUser) as { id?: string }).id ?? "");
      } catch {
        setCurrentAccountId("");
      }
    }
    getAdminAccounts()
      .then(setAccounts)
      .catch((cause: unknown) => setError(cause instanceof Error ? cause.message : "Không tải được tài khoản."))
      .finally(() => setLoading(false));
  }, []);

  /** Chọn hoặc bỏ chọn một tài khoản trong bảng. */
  function toggleAccount(id: string) {
    setSelectedIds((current) => current.includes(id)
      ? current.filter((selectedId) => selectedId !== id)
      : [...current, id]);
  }

  /** Chọn hoặc bỏ chọn toàn bộ tài khoản đang hiển thị sau khi lọc. */
  function toggleVisibleAccounts(checked: boolean) {
    setSelectedIds((current) => checked
      ? Array.from(new Set([...current, ...selectableIds]))
      : current.filter((id) => !selectableIds.includes(id)));
  }

  /** Xóa hàng loạt tài khoản đã chọn và tải lại bảng sau khi xác nhận. */
  async function handleBulkDelete() {
    if (!selectedIds.length) return;
    if (!window.confirm(`Bạn có chắc muốn xóa ${selectedIds.length} tài khoản đã chọn?`)) return;

    setBusy(true);
    setError("");
    setNotice("");
    try {
      const result = await deleteAdminAccounts(selectedIds);
      setAccounts(await getAdminAccounts());
      setSelectedIds([]);
      setNotice(`Đã xóa ${result.deletedCount} tài khoản.`);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Không thể xóa các tài khoản đã chọn.");
    } finally {
      setBusy(false);
    }
  }

  /** Lưu vai trò mới cho tài khoản được chọn trong bảng. */
  async function handleRoleUpdate(account: AdminAccount, id: string) {
    const role = roleDrafts[id] ?? account.role;
    if (role === account.role) return;

    setSavingRoleId(id);
    setError("");
    setNotice("");
    try {
      const updatedAccount = await updateAdminAccountRole(id, role);
      setAccounts((current) => current.map((item) => (item.id ?? item._id) === id ? { ...item, ...updatedAccount } : item));
      setRoleDrafts((current) => {
        const next = { ...current };
        delete next[id];
        return next;
      });
      setNotice(`Đã cập nhật vai trò của ${account.name}.`);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Không thể cập nhật vai trò.");
    } finally {
      setSavingRoleId("");
    }
  }

  return (
    <div className="w-full">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3 border-b border-[#c3c4c7] pb-4">
        <div>
          <h1 className="text-[23px] font-normal">Tài khoản</h1>
          <p className="mt-1 text-[13px] text-[#50575e]">Danh sách tài khoản cửa hàng.</p>
        </div>
        <Link className="rounded-[3px] border border-[#2271b1] bg-[#2271b1] px-3 py-1.5 text-[13px] text-white hover:border-[#135e96] hover:bg-[#135e96]" href="/admin/accounts/new">
          Thêm tài khoản
        </Link>
      </div>

      {error && <p className="mb-4 border-l-4 border-[#d63638] bg-white px-4 py-3 text-[13px] text-[#3c434a]">{error}</p>}
      {notice && <p className="mb-4 border-l-4 border-[#00a32a] bg-white px-4 py-3 text-[13px] text-[#3c434a]">{notice}</p>}

      <div className="mb-3 flex flex-wrap items-center justify-between gap-3 text-[13px]">
        <span className="text-[#50575e]">Tất cả ({accounts.length})</span>
        <div className="flex flex-wrap items-center gap-2">
          <label className="sr-only" htmlFor="account-role-filter">Lọc theo vai trò</label>
          <select
            className="h-9 rounded-[2px] border border-[#8c8f94] bg-white px-2 text-[13px] outline-none focus:border-[#2271b1]"
            id="account-role-filter"
            value={roleFilter}
            onChange={(event) => setRoleFilter(event.target.value as typeof roleFilter)}
          >
            <option value="all">Tất cả vai trò</option>
            <option value="customer">Khách hàng</option>
            <option value="admin">Quản trị viên</option>
          </select>
          <form className="flex gap-1" onSubmit={(event) => event.preventDefault()} role="search">
            <label className="sr-only" htmlFor="account-search">Tìm tài khoản</label>
            <input
              className="h-9 w-56 rounded-[2px] border border-[#8c8f94] bg-white px-2 text-[13px] outline-none focus:border-[#2271b1] focus:shadow-[0_0_0_1px_#2271b1]"
              id="account-search"
              placeholder="Tìm tài khoản…"
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
            <button className="rounded-[3px] border border-[#2271b1] bg-white px-3 text-[13px] text-[#2271b1] hover:bg-[#f0f6fc]" type="submit">
              Tìm kiếm
            </button>
          </form>
        </div>
      </div>

      <div className="mb-3 flex flex-wrap items-center gap-2 border border-[#c3c4c7] bg-white p-2.5 text-[13px]">
        <span className="mr-1">Thao tác hàng loạt</span>
        <select aria-label="Chọn thao tác hàng loạt" className="h-8 rounded-[2px] border border-[#8c8f94] bg-white px-2" defaultValue="delete">
          <option value="delete">Xóa</option>
        </select>
        <button className="h-8 rounded-[3px] border border-[#2271b1] bg-white px-3 text-[#2271b1] hover:bg-[#f0f6fc] disabled:cursor-not-allowed disabled:opacity-50" disabled={busy || selectedIds.length === 0} onClick={() => void handleBulkDelete()} type="button">
          Áp dụng
        </button>
        <span aria-live="polite" className="text-[#646970]">
          {selectedIds.length > 0 ? `Đã chọn ${selectedIds.length} tài khoản` : "Chọn tài khoản bằng ô tích ở đầu mỗi dòng"}
        </span>
        {selectedIds.length > 0 && (
          <button className="ml-auto text-[#50575e] hover:text-[#1d2327]" onClick={() => setSelectedIds([])} type="button">
            Bỏ chọn
          </button>
        )}
      </div>

      <div className="overflow-x-auto border border-[#c3c4c7] bg-white">
        <table className="w-full border-collapse text-left text-[13px]">
          <thead className="bg-[#f6f7f7] text-[#1d2327]">
            <tr className="border-b border-[#c3c4c7]">
              <th className="w-10 px-3 py-3">
                <input
                  aria-label="Chọn tất cả tài khoản đang hiển thị"
                  checked={allVisibleSelected}
                  className="size-4 accent-[#3858e9]"
                  disabled={selectableIds.length === 0}
                  type="checkbox"
                  onChange={(event) => toggleVisibleAccounts(event.target.checked)}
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
              <tr><td className="px-4 py-4 text-[#50575e]" colSpan={6}>Đang tải tài khoản…</td></tr>
            ) : accounts.length === 0 ? (
              <tr><td className="px-4 py-4 text-[#50575e]" colSpan={6}>Chưa có tài khoản nào.</td></tr>
            ) : filteredAccounts.length === 0 ? (
              <tr><td className="px-4 py-4 text-[#50575e]" colSpan={6}>Không tìm thấy tài khoản phù hợp.</td></tr>
            ) : filteredAccounts.map((account) => {
              const id = account.id ?? account._id ?? "";
              const isCurrentAccount = id === currentAccountId;
              return (
              <tr className="border-b border-[#dcdcde] last:border-0 hover:bg-[#f6f7f7]" key={id}>
                <td className="px-3 py-3">
                  <input
                    aria-label={`Chọn tài khoản ${account.name}`}
                    checked={selectedIds.includes(id)}
                    className="size-4 accent-[#3858e9]"
                    disabled={isCurrentAccount || busy}
                    title={isCurrentAccount ? "Không thể chọn tài khoản đang đăng nhập" : undefined}
                    type="checkbox"
                    onChange={() => toggleAccount(id)}
                  />
                </td>
                <td className="px-4 py-3 font-medium">{account.name}</td>
                <td className="px-4 py-3">{account.username || "—"}</td>
                <td className="px-4 py-3">{account.email || "—"}</td>
                <td className="px-4 py-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <select
                      aria-label={`Vai trò của ${account.name}`}
                      className="h-8 rounded-[2px] border border-[#8c8f94] bg-white px-2 text-[13px]"
                      disabled={id === currentAccountId || savingRoleId === id}
                      value={roleDrafts[id] ?? account.role}
                      onChange={(event) => setRoleDrafts((current) => ({ ...current, [id]: event.target.value as "customer" | "admin" }))}
                    >
                      <option value="customer">Khách hàng</option>
                      <option value="admin">Quản trị viên</option>
                    </select>
                    {id !== currentAccountId && (roleDrafts[id] ?? account.role) !== account.role && (
                      <button
                        className="text-[12px] font-medium text-[#2271b1] hover:underline disabled:opacity-50"
                        disabled={savingRoleId === id}
                        onClick={() => void handleRoleUpdate(account, id)}
                        type="button"
                      >
                        {savingRoleId === id ? "Đang lưu…" : "Lưu"}
                      </button>
                    )}
                  </div>
                </td>
                <td className="px-4 py-3">{account.createdAt ? new Date(account.createdAt).toLocaleDateString("vi-VN") : "—"}</td>
              </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

/** Tạo tài khoản customer hoặc admin từ biểu mẫu quản trị. */
export function AdminAccountCreate() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  /** Gửi thông tin tài khoản mới và mở danh sách khi tạo thành công. */
  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    const form = event.currentTarget;
    const formData = new FormData(form);
    const identifier = String(formData.get("identifier")).trim();
    try {
      await createAdminAccount({
        name: String(formData.get("name")).trim(),
        ...(identifier.includes("@") ? { email: identifier } : { username: identifier }),
        password: String(formData.get("password")),
        role: String(formData.get("role")) as "customer" | "admin",
      });
      router.push("/admin/accounts");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Không thể tạo tài khoản.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="w-full max-w-3xl">
      <div className="mb-5 border-b border-[#c3c4c7] pb-4">
        <h1 className="text-[23px] font-normal">Thêm tài khoản</h1>
        <p className="mt-1 text-[13px] text-[#50575e]">Tạo tài khoản mới cho cửa hàng.</p>
      </div>

      {error && <p className="mb-4 border-l-4 border-[#d63638] bg-white px-4 py-3 text-[13px] text-[#3c434a]">{error}</p>}

      <form className="space-y-4 border border-[#c3c4c7] bg-white p-5" onSubmit={handleSubmit}>
        <label className="block max-w-xl text-[13px] font-medium">
          Tên hiển thị
          <input className={`${fieldClassName} mt-1.5`} name="name" minLength={2} required />
        </label>
        <label className="block max-w-xl text-[13px] font-medium">
          Email hoặc tên đăng nhập
          <input className={`${fieldClassName} mt-1.5`} name="identifier" autoComplete="username" required />
        </label>
        <label className="block max-w-xl text-[13px] font-medium">
          Mật khẩu
          <input className={`${fieldClassName} mt-1.5`} name="password" type="password" minLength={8} autoComplete="new-password" required />
        </label>
        <label className="block max-w-xl text-[13px] font-medium">
          Vai trò
          <select className={`${fieldClassName} mt-1.5`} name="role" defaultValue="customer">
            <option value="customer">Khách hàng</option>
            <option value="admin">Quản trị viên</option>
          </select>
        </label>
        <div className="flex gap-2 pt-2">
          <button className="rounded-[3px] border border-[#2271b1] bg-[#2271b1] px-3 py-1.5 text-[13px] text-white hover:border-[#135e96] hover:bg-[#135e96] disabled:opacity-60" disabled={busy}>
            {busy ? "Đang tạo…" : "Thêm tài khoản"}
          </button>
          <Link className="rounded-[3px] border border-[#2271b1] bg-white px-3 py-1.5 text-[13px] text-[#2271b1] hover:bg-[#f0f6fc]" href="/admin/accounts">
            Hủy
          </Link>
        </div>
      </form>
    </div>
  );
}
