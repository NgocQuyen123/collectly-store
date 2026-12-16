"use client";

import { useState } from "react";
import { formatDate } from "@/lib/format";
import { AdminAlert } from "../components/admin-alert";
import { AdminBadge } from "../components/admin-badge";
import { AdminPageHeader } from "../components/admin-page-header";
import { AdminTable, Td } from "../components/admin-table";
import { AdminToolbar } from "../components/admin-toolbar";
import { Pagination } from "../components/pagination";
import { PromptModal } from "../components/prompt-modal";
import { StatusTabs } from "../components/status-tabs";
import { useAdminAction } from "../hooks/useAdminAction";
import { useAdminList } from "../hooks/useAdminList";
import { getUsers, setUserStatus } from "./api";
import { CustomerDetailDrawer } from "./components/customer-detail-drawer";
import { LOCK_REASONS, type AdminUser } from "./types";

/** Quản lý khách hàng (UC33): tìm, xem hồ sơ & đơn, khoá / mở khoá. */
export function AdminCustomers() {
  const list = useAdminList("customers", { role: "customer", status: "", search: "" }, getUsers);
  const action = useAdminAction();
  const [selected, setSelected] = useState<AdminUser | null>(null);
  const [locking, setLocking] = useState(false);
  const page = list.data;

  async function changeStatus(user: AdminUser, status: "active" | "locked", reason?: string) {
    const updated = await action.run(
      () => setUserStatus(user._id, status, reason),
      status === "locked" ? `Đã khoá tài khoản ${user.name}.` : `Đã mở khoá tài khoản ${user.name}.`,
    );
    if (updated) {
      setSelected({ ...user, ...updated });
      setLocking(false);
      list.reload();
    }
  }

  return (
    <div className="w-full">
      <AdminPageHeader title="Khách hàng" />
      {list.error && <AdminAlert>{list.error}</AdminAlert>}
      {action.notice && (
        <AdminAlert tone={action.notice.tone} onDismiss={action.clear}>
          {action.notice.text}
        </AdminAlert>
      )}
      <StatusTabs
        tabs={[
          { value: "", label: "Tất cả" },
          { value: "active", label: "Hoạt động" },
          { value: "locked", label: "Đã khoá" },
        ]}
        value={list.filters.status}
        onChange={(status) => list.setFilter({ status })}
      />
      <AdminToolbar search={list.filters.search} onSearch={(search) => list.setFilter({ search })} placeholder="Tên, email, số điện thoại…" />
      <AdminTable
        loading={list.loading}
        rowCount={page?.data.length ?? 0}
        empty="Không tìm thấy khách hàng."
        columns={[{ label: "Khách hàng" }, { label: "Email" }, { label: "Điện thoại" }, { label: "Trạng thái" }, { label: "Ngày đăng ký" }]}
        footer={<Pagination page={list.page} pageSize={page?.limit ?? 20} total={page?.total ?? 0} unit="khách hàng" onPageChange={list.setPage} />}
      >
        {page?.data.map((user) => (
          <tr key={user._id}>
            <Td>
              <button type="button" className="font-semibold text-[#2271b1] hover:underline" onClick={() => setSelected(user)}>
                {user.name}
              </button>
            </Td>
            <Td>{user.email ?? user.username ?? "—"}</Td>
            <Td>{user.phone || "—"}</Td>
            <Td>{user.status === "active" ? <AdminBadge tone="green">Hoạt động</AdminBadge> : <AdminBadge tone="red">Đã khoá</AdminBadge>}</Td>
            <Td>{formatDate(user.createdAt)}</Td>
          </tr>
        ))}
      </AdminTable>
      {selected && (
        <CustomerDetailDrawer
          user={selected}
          busy={action.busy}
          onClose={() => setSelected(null)}
          onLock={() => setLocking(true)}
          onUnlock={() => void changeStatus(selected, "active")}
        />
      )}
      {selected && locking && (
        <PromptModal
          title={`Khoá tài khoản ${selected.name}`}
          message="Khách sẽ bị đăng xuất và không thể đăng nhập cho tới khi được mở khoá."
          options={LOCK_REASONS}
          required
          danger
          busy={action.busy}
          confirmLabel="Khoá tài khoản"
          onClose={() => setLocking(false)}
          onConfirm={(reason) => void changeStatus(selected, "locked", reason)}
        />
      )}
    </div>
  );
}
