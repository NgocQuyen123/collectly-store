"use client";

import { useState } from "react";
import { formatDate } from "@/lib/format";
import { AdminAlert } from "../components/admin-alert";
import { AdminBadge } from "../components/admin-badge";
import { AdminPageHeader } from "../components/admin-page-header";
import { AdminTable, Td } from "../components/admin-table";
import { AdminToolbar } from "../components/admin-toolbar";
import { adminPrimaryButtonClassName, adminRowActionClassName } from "../components/form-styles";
import { Pagination } from "../components/pagination";
import { PromptModal } from "../components/prompt-modal";
import { StatusTabs } from "../components/status-tabs";
import { useAdminAction } from "../hooks/useAdminAction";
import { useAdminList } from "../hooks/useAdminList";
import { STAFF_PERMISSIONS } from "../shell/admin-permissions";
import { getUsers, setUserStatus } from "./api";
import { ResetPasswordModal } from "./components/reset-password-modal";
import { StaffFormModal } from "./components/staff-form-modal";
import { ROLE_TEXT, type AdminUser } from "./types";

const permissionLabel = (value: string) => STAFF_PERMISSIONS.find((item) => item.value === value)?.label ?? value;

/** Nhân viên & phân quyền (UC39, chỉ admin): thêm, sửa thông tin + quyền, đặt lại mật khẩu, khoá/mở khoá. */
export function AdminStaff() {
  const list = useAdminList("staff", { role: "staff", status: "", search: "" }, getUsers);
  const action = useAdminAction();
  const [editing, setEditing] = useState<AdminUser | "new" | null>(null);
  const [locking, setLocking] = useState<AdminUser | null>(null);
  const [resetting, setResetting] = useState<AdminUser | null>(null);
  const page = list.data;

  async function changeStatus(user: AdminUser, status: "active" | "locked", reason?: string) {
    const done = await action.run(
      () => setUserStatus(user._id, status, reason),
      status === "locked" ? "Đã khoá tài khoản." : "Đã mở khoá tài khoản.",
    );
    if (done) {
      setLocking(null);
      list.reload();
    }
  }

  return (
    <div className="w-full">
      <AdminPageHeader
        title="Nhân viên"
        description="Nhân viên chỉ thấy và thao tác được các mục được cấp quyền."
        actions={
          <button type="button" className={adminPrimaryButtonClassName} onClick={() => setEditing("new")}>
            Thêm nhân viên
          </button>
        }
      />
      {list.error && <AdminAlert>{list.error}</AdminAlert>}
      {action.notice && (
        <AdminAlert tone={action.notice.tone} onDismiss={action.clear}>
          {action.notice.text}
        </AdminAlert>
      )}
      <StatusTabs
        tabs={[
          { value: "staff", label: ROLE_TEXT.staff },
          { value: "admin", label: ROLE_TEXT.admin },
        ]}
        value={list.filters.role}
        onChange={(role) => list.setFilter({ role })}
      />
      <AdminToolbar
        search={list.filters.search}
        onSearch={(search) => list.setFilter({ search })}
        placeholder="Tên, email…"
      />
      <AdminTable
        loading={list.loading}
        rowCount={page?.data.length ?? 0}
        empty="Chưa có tài khoản."
        columns={[
          { label: "Tên" },
          { label: "Email" },
          { label: "Quyền" },
          { label: "Trạng thái" },
          { label: "Ngày tạo" },
        ]}
        footer={
          <Pagination
            page={list.page}
            pageSize={page?.limit ?? 20}
            total={page?.total ?? 0}
            unit="tài khoản"
            onPageChange={list.setPage}
          />
        }
      >
        {page?.data.map((user) => (
          <tr key={user._id}>
            <Td>
              <strong>{user.name}</strong>
              <div className="flex flex-wrap gap-2">
                {user.role === "staff" && (
                  <>
                    <button type="button" className={adminRowActionClassName} onClick={() => setEditing(user)}>
                      Sửa / phân quyền
                    </button>
                    <span className="text-[#c3c4c7]">|</span>
                    <button type="button" className={adminRowActionClassName} onClick={() => setResetting(user)}>
                      Đặt lại mật khẩu
                    </button>
                    <span className="text-[#c3c4c7]">|</span>
                  </>
                )}
                {user.status === "active" ? (
                  <button
                    type="button"
                    className="text-[12px] text-[#b32d2e] hover:underline"
                    onClick={() => setLocking(user)}
                  >
                    Khoá
                  </button>
                ) : (
                  <button
                    type="button"
                    className={adminRowActionClassName}
                    disabled={action.busy}
                    onClick={() => void changeStatus(user, "active")}
                  >
                    Mở khoá
                  </button>
                )}
              </div>
            </Td>
            <Td>{user.email ?? "—"}</Td>
            <Td className="max-w-95 text-[12px]">
              {user.role === "admin" ? "Toàn quyền" : user.permissions.map(permissionLabel).join(", ") || "—"}
            </Td>
            <Td>
              {user.status === "active" ? (
                <AdminBadge tone="green">Hoạt động</AdminBadge>
              ) : (
                <AdminBadge tone="red">Đã khoá</AdminBadge>
              )}
            </Td>
            <Td>{formatDate(user.createdAt)}</Td>
          </tr>
        ))}
      </AdminTable>
      {editing && (
        <StaffFormModal
          staff={editing === "new" ? null : editing}
          onClose={() => setEditing(null)}
          onSaved={(message) => {
            setEditing(null);
            action.setNotice({ tone: "success", text: message });
            list.reload();
          }}
        />
      )}
      {resetting && (
        <ResetPasswordModal
          staff={resetting}
          onClose={() => setResetting(null)}
          onDone={(message) => {
            setResetting(null);
            action.setNotice({ tone: "success", text: message });
          }}
        />
      )}
      {locking && (
        <PromptModal
          title={`Khoá tài khoản ${locking.name}`}
          placeholder="Lý do khoá"
          required
          danger
          busy={action.busy}
          confirmLabel="Khoá"
          onClose={() => setLocking(null)}
          onConfirm={(reason) => void changeStatus(locking, "locked", reason)}
        />
      )}
    </div>
  );
}
