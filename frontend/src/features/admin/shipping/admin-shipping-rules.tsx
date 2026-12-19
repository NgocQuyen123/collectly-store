"use client";

import { useState } from "react";
import { formatDate, money } from "@/lib/format";
import { useApiQuery } from "@/lib/use-api-query";
import { AdminAlert } from "../components/admin-alert";
import { AdminBadge } from "../components/admin-badge";
import { AdminPageHeader } from "../components/admin-page-header";
import { AdminTable, Td } from "../components/admin-table";
import { adminPrimaryButtonClassName, adminRowActionClassName } from "../components/form-styles";
import { useAdminAction } from "../hooks/useAdminAction";
import { useConfirm } from "../hooks/useConfirm";
import { deleteShippingRule, getShippingRules, setShippingRuleActive } from "./api";
import { RuleFormModal } from "./components/rule-form-modal";
import { describeAreas, ruleState } from "./rule-form-model";
import type { ShippingRule } from "./types";

/** Miễn phí vận chuyển theo khu vực (UC30). */
export function AdminShippingRules() {
  const query = useApiQuery("shipping-rules", getShippingRules);
  const action = useAdminAction();
  const { confirm, dialog } = useConfirm();
  const [editing, setEditing] = useState<ShippingRule | "new" | null>(null);
  const rules = query.data ?? [];

  const runAndReload = (task: () => Promise<unknown>, success: string) =>
    void action.run(task, success).then((result) => {
      if (result !== undefined) query.reload();
    });

  return (
    <div className="w-full">
      {dialog}
      <AdminPageHeader
        title="Miễn phí vận chuyển"
        description="Đơn hàng giao tới khu vực đủ điều kiện được giảm phí ship. Nhiều chương trình cùng khớp thì áp dụng mức giảm cao nhất."
        actions={
          <button type="button" className={adminPrimaryButtonClassName} onClick={() => setEditing("new")}>
            Thêm chương trình
          </button>
        }
      />
      {query.error && <AdminAlert>{query.error}</AdminAlert>}
      {action.notice && (
        <AdminAlert tone={action.notice.tone} onDismiss={action.clear}>
          {action.notice.text}
        </AdminAlert>
      )}
      <AdminTable
        loading={query.loading}
        rowCount={rules.length}
        empty="Chưa có chương trình miễn phí vận chuyển."
        minWidth={900}
        columns={[{ label: "Chương trình" }, { label: "Khu vực" }, { label: "Điều kiện" }, { label: "Thời gian" }, { label: "Trạng thái" }]}
      >
        {rules.map((rule) => {
          const state = ruleState(rule);
          return (
            <tr key={rule._id}>
              <Td>
                <button type="button" className="font-semibold text-[#2271b1] hover:underline" onClick={() => setEditing(rule)}>
                  {rule.name}
                </button>
                <div className="flex gap-2">
                  <button type="button" className={adminRowActionClassName} onClick={() => setEditing(rule)}>
                    Sửa
                  </button>
                  <span className="text-[#c3c4c7]">|</span>
                  <button
                    type="button"
                    className={adminRowActionClassName}
                    disabled={action.busy}
                    onClick={() => runAndReload(() => setShippingRuleActive(rule._id, !rule.isActive), rule.isActive ? "Đã tạm dừng chương trình." : "Đã kích hoạt chương trình.")}
                  >
                    {rule.isActive ? "Tạm dừng" : "Kích hoạt"}
                  </button>
                  <span className="text-[#c3c4c7]">|</span>
                  <button
                    type="button"
                    className="text-[12px] text-[#b32d2e] hover:underline"
                    disabled={action.busy}
                    onClick={async () => {
                      const ok = await confirm({
                        title: "Xoá chương trình",
                        message: `Xoá chương trình “${rule.name}”?`,
                        confirmLabel: "Xoá",
                        danger: true,
                      });
                      if (ok) runAndReload(() => deleteShippingRule(rule._id), "Đã xoá chương trình.");
                    }}
                  >
                    Xoá
                  </button>
                </div>
              </Td>
              <Td className="max-w-[320px] text-[12px]">{describeAreas(rule.areas)}</Td>
              <Td className="text-[12px]">
                <div>Đơn từ {money.format(rule.minOrderValue)}</div>
                <div>{rule.maxDiscount ? `Giảm tối đa ${money.format(rule.maxDiscount)}` : "Miễn phí toàn bộ"}</div>
              </Td>
              <Td className="whitespace-nowrap text-[12px]">
                {rule.startsAt ? formatDate(rule.startsAt) : "Không giới hạn"} → {rule.endsAt ? formatDate(rule.endsAt) : "Không giới hạn"}
              </Td>
              <Td>
                <AdminBadge tone={state.tone}>{state.text}</AdminBadge>
              </Td>
            </tr>
          );
        })}
      </AdminTable>
      {editing && (
        <RuleFormModal
          rule={editing === "new" ? null : editing}
          onClose={() => setEditing(null)}
          onSaved={(message) => {
            setEditing(null);
            action.setNotice({ tone: "success", text: message });
            query.reload();
          }}
        />
      )}
    </div>
  );
}
