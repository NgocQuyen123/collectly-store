"use client";

import { useState } from "react";
import { formatDateTime } from "@/lib/format";
import { useApiQuery } from "@/lib/use-api-query";
import { AdminAlert } from "../components/admin-alert";
import { AdminBadge } from "../components/admin-badge";
import { AdminPageHeader } from "../components/admin-page-header";
import { AdminTable, Td } from "../components/admin-table";
import { adminPrimaryButtonClassName, adminRowActionClassName } from "../components/form-styles";
import { useAdminAction } from "../hooks/useAdminAction";
import { useConfirm } from "../hooks/useConfirm";
import { cancelCampaign, getCampaigns, sendCampaign } from "./api";
import { CampaignFormModal } from "./components/campaign-form-modal";
import { AUDIENCE_TEXT, CAMPAIGN_STATUS_TEXT, CAMPAIGN_STATUS_TONE, type Campaign } from "./types";

const EDITABLE = ["draft", "scheduled", "failed"];

/** Gửi thông báo khuyến mãi (UC38). */
export function AdminCampaigns() {
  const query = useApiQuery("campaigns", getCampaigns);
  const action = useAdminAction();
  const { confirm, dialog } = useConfirm();
  const [editing, setEditing] = useState<Campaign | "new" | null>(null);
  const campaigns = query.data ?? [];

  const runAndReload = (task: () => Promise<unknown>, success: string) =>
    void action.run(task, success).then((result) => {
      if (result !== undefined) query.reload();
    });

  return (
    <div className="w-full">
      {dialog}
      <AdminPageHeader
        title="Gửi thông báo"
        description="Gửi thông báo khuyến mãi qua web và email cho nhóm khách hàng chọn lọc."
        actions={
          <button type="button" className={adminPrimaryButtonClassName} onClick={() => setEditing("new")}>
            Tạo chiến dịch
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
        rowCount={campaigns.length}
        empty="Chưa có chiến dịch."
        minWidth={900}
        columns={[{ label: "Chiến dịch" }, { label: "Đối tượng" }, { label: "Kênh" }, { label: "Người nhận", className: "text-right" }, { label: "Thời gian" }, { label: "Trạng thái" }]}
      >
        {campaigns.map((campaign) => {
          const editable = EDITABLE.includes(campaign.status);
          return (
            <tr key={campaign._id}>
              <Td>
                <strong>{campaign.name}</strong>
                <div className="text-[12px] text-[#646970]">{campaign.title}</div>
                {editable && (
                  <div className="flex gap-2">
                    <button type="button" className={adminRowActionClassName} onClick={() => setEditing(campaign)}>
                      Sửa
                    </button>
                    <span className="text-[#c3c4c7]">|</span>
                    <button
                      type="button"
                      className={adminRowActionClassName}
                      disabled={action.busy}
                      onClick={async () => {
                        const ok = await confirm({
                          title: "Gửi chiến dịch",
                          message: `Gửi “${campaign.name}” ngay cho toàn bộ người nhận?`,
                          confirmLabel: "Gửi ngay",
                        });
                        if (ok) runAndReload(() => sendCampaign(campaign._id), "Đã gửi chiến dịch.");
                      }}
                    >
                      Gửi ngay
                    </button>
                    {campaign.status === "scheduled" && (
                      <>
                        <span className="text-[#c3c4c7]">|</span>
                        <button
                          type="button"
                          className="text-[12px] text-[#b32d2e] hover:underline"
                          disabled={action.busy}
                          onClick={() => runAndReload(() => cancelCampaign(campaign._id), "Đã huỷ lịch gửi.")}
                        >
                          Huỷ lịch
                        </button>
                      </>
                    )}
                  </div>
                )}
              </Td>
              <Td className="text-[12px]">{AUDIENCE_TEXT[campaign.audience.type]}</Td>
              <Td className="text-[12px]">{[campaign.sendWeb && "Web", campaign.sendEmail && "Email"].filter(Boolean).join(", ")}</Td>
              <Td className="text-right">
                {campaign.recipientCount}
                {campaign.sendEmail && <div className="text-[12px] text-[#646970]">{campaign.emailCount} email</div>}
              </Td>
              <Td className="whitespace-nowrap text-[12px]">
                {campaign.sentAt
                  ? `Gửi ${formatDateTime(campaign.sentAt)}`
                  : campaign.scheduledAt
                    ? `Hẹn ${formatDateTime(campaign.scheduledAt)}`
                    : `Tạo ${formatDateTime(campaign.createdAt)}`}
              </Td>
              <Td>
                <AdminBadge tone={CAMPAIGN_STATUS_TONE[campaign.status]}>{CAMPAIGN_STATUS_TEXT[campaign.status]}</AdminBadge>
                {campaign.error && <div className="mt-1 text-[12px] text-[#d63638]">{campaign.error}</div>}
              </Td>
            </tr>
          );
        })}
      </AdminTable>
      {editing && (
        <CampaignFormModal
          campaign={editing === "new" ? null : editing}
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
