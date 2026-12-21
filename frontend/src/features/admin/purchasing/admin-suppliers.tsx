"use client";

import { useState } from "react";
import { useApiQuery } from "@/lib/use-api-query";
import { AdminAlert } from "../components/admin-alert";
import { AdminBadge } from "../components/admin-badge";
import { AdminPageHeader } from "../components/admin-page-header";
import { AdminTable, Td } from "../components/admin-table";
import { AdminToolbar } from "../components/admin-toolbar";
import { adminPrimaryButtonClassName, adminRowActionClassName } from "../components/form-styles";
import { useAdminAction } from "../hooks/useAdminAction";
import { getSuppliers, setSupplierActive } from "./api";
import { SupplierFormModal } from "./components/supplier-form-modal";
import type { Supplier } from "./types";

type Editing = { supplier?: Supplier } | null;

/** Nhà cung cấp: thêm, sửa, ngừng / mở lại giao dịch (không xoá vì phiếu nhập cũ còn tham chiếu). */
export function AdminSuppliers() {
  const [search, setSearch] = useState("");
  const [showAll, setShowAll] = useState(true);
  const list = useApiQuery(`suppliers:${search}:${showAll}`, () => getSuppliers({ search, all: showAll }));
  const action = useAdminAction();
  const [editing, setEditing] = useState<Editing>(null);
  const rows = list.data ?? [];

  const toggle = (supplier: Supplier) =>
    void action
      .run(
        () => setSupplierActive(supplier._id, !supplier.isActive),
        supplier.isActive ? `Đã ngừng giao dịch với ${supplier.name}.` : `Đã mở lại ${supplier.name}.`,
      )
      .then(list.reload);

  return (
    <div className="w-full">
      <AdminPageHeader
        title="Nhà cung cấp"
        description="Chọn nhà cung cấp khi tạo phiếu nhập kho. Nhà cung cấp đã ngừng không hiện trong form nhập."
        actions={
          <button type="button" className={adminPrimaryButtonClassName} onClick={() => setEditing({})}>
            Thêm nhà cung cấp
          </button>
        }
      />
      {list.error && <AdminAlert>{list.error}</AdminAlert>}
      {action.notice && (
        <AdminAlert tone={action.notice.tone} onDismiss={action.clear}>
          {action.notice.text}
        </AdminAlert>
      )}
      <AdminToolbar
        search={search}
        onSearch={setSearch}
        placeholder="Tên, điện thoại, mã số thuế"
        filters={
          <label className="flex items-center gap-2 text-[13px]">
            <input type="checkbox" checked={!showAll} onChange={(event) => setShowAll(!event.target.checked)} />
            Chỉ nhà cung cấp đang giao dịch
          </label>
        }
      />
      <AdminTable
        loading={list.loading}
        rowCount={rows.length}
        empty="Chưa có nhà cung cấp."
        columns={[
          { label: "Tên" },
          { label: "Liên hệ" },
          { label: "Mã số thuế" },
          { label: "Địa chỉ" },
          { label: "Trạng thái" },
          { label: "" },
        ]}
      >
        {rows.map((supplier) => (
          <tr key={supplier._id}>
            <Td>
              <strong>{supplier.name}</strong>
              {supplier.note && <div className="text-[12px] text-[#646970]">{supplier.note}</div>}
            </Td>
            <Td>
              {supplier.phone ?? "—"}
              {supplier.email && <div className="text-[12px] text-[#646970]">{supplier.email}</div>}
            </Td>
            <Td>{supplier.taxCode ?? "—"}</Td>
            <Td>{supplier.address ?? "—"}</Td>
            <Td>
              <AdminBadge tone={supplier.isActive ? "green" : "gray"}>
                {supplier.isActive ? "Đang giao dịch" : "Ngừng"}
              </AdminBadge>
            </Td>
            <Td className="whitespace-nowrap text-right">
              <button type="button" className={adminRowActionClassName} onClick={() => setEditing({ supplier })}>
                Sửa
              </button>
              <span className="mx-1 text-[#c3c4c7]">|</span>
              <button
                type="button"
                className={adminRowActionClassName}
                disabled={action.busy}
                onClick={() => toggle(supplier)}
              >
                {supplier.isActive ? "Ngừng giao dịch" : "Mở lại"}
              </button>
            </Td>
          </tr>
        ))}
      </AdminTable>
      {editing && (
        <SupplierFormModal
          supplier={editing.supplier}
          onClose={() => setEditing(null)}
          onSaved={(message) => {
            setEditing(null);
            action.setNotice({ tone: "success", text: message });
            list.reload();
          }}
        />
      )}
    </div>
  );
}
