"use client";

import { RETURN_STATUS_LABELS, RETURN_TYPE_LABELS, type ReturnStatus } from "@/features/returns/types";
import { formatDateTime } from "@/lib/format";
import { AdminAlert } from "../components/admin-alert";
import { AdminBadge, type BadgeTone } from "../components/admin-badge";
import { AdminPageHeader } from "../components/admin-page-header";
import { AdminTable, Td } from "../components/admin-table";
import { AdminToolbar } from "../components/admin-toolbar";
import { adminRowActionClassName } from "../components/form-styles";
import { Pagination } from "../components/pagination";
import { PromptModal } from "../components/prompt-modal";
import { StatusTabs } from "../components/status-tabs";
import { ReceiveReturnModal } from "./components/receive-return-modal";
import { ReturnDetailDrawer } from "./components/return-detail-drawer";
import { useAdminReturns } from "./hooks/useAdminReturns";

const STATUS_TONE: Record<ReturnStatus, BadgeTone> = {
  pending: "yellow",
  approved: "blue",
  rejected: "red",
  received: "blue",
  completed: "green",
  cancelled: "gray",
};

const REJECT_REASONS = [
  "Quá thời hạn trả hàng",
  "Sản phẩm không còn nguyên vẹn / thiếu phụ kiện",
  "Lỗi do người dùng",
  "Thông tin / hình ảnh không đủ chứng minh",
];

/** Trả hàng / hoàn tiền (UC29). */
export function AdminReturns() {
  const { list, action, selected, dialog, select, openDialog, approve, reject, receive } = useAdminReturns();
  const page = list.data;

  return (
    <div className="w-full">
      <AdminPageHeader title="Trả hàng / hoàn tiền" description="Duyệt yêu cầu để chuyển khoản hoàn sang Tài chính. Xác nhận nhận hàng riêng khi hàng về kho." />
      {list.error && <AdminAlert>{list.error}</AdminAlert>}
      {action.notice && (
        <AdminAlert tone={action.notice.tone} onDismiss={action.clear}>
          {action.notice.text}
        </AdminAlert>
      )}
      <StatusTabs
        tabs={[
          { value: "", label: "Tất cả" },
          ...(Object.keys(RETURN_STATUS_LABELS) as ReturnStatus[]).map((status) => ({ value: status, label: RETURN_STATUS_LABELS[status] })),
        ]}
        value={list.filters.status}
        onChange={(status) => list.setFilter({ status })}
      />
      <AdminToolbar search={list.filters.search} onSearch={(search) => list.setFilter({ search })} placeholder="Mã đơn…" />
      <AdminTable
        loading={list.loading}
        rowCount={page?.data.length ?? 0}
        empty="Không có yêu cầu trả hàng."
        columns={[{ label: "Đơn hàng" }, { label: "Loại" }, { label: "Sản phẩm" }, { label: "Lý do" }, { label: "Trạng thái" }, { label: "Ngày gửi" }]}
        footer={<Pagination page={list.page} pageSize={page?.limit ?? 20} total={page?.total ?? 0} unit="yêu cầu" onPageChange={list.setPage} />}
      >
        {page?.data.map((request) => (
          <tr key={request._id}>
            <Td>
              <button type="button" className="font-semibold text-[#2271b1] hover:underline" onClick={() => select(request)}>
                {request.orderCode}
              </button>
              <div>
                <button type="button" className={adminRowActionClassName} onClick={() => select(request)}>
                  Xem chi tiết
                </button>
              </div>
            </Td>
            <Td>{RETURN_TYPE_LABELS[request.type]}</Td>
            <Td className="text-[12px]">
              {request.items.map((item) => (
                <div key={item.sku}>
                  {item.quantity} × {item.name}
                </div>
              ))}
            </Td>
            <Td className="max-w-[240px] text-[12px]">{request.reason}</Td>
            <Td>
              <AdminBadge tone={STATUS_TONE[request.status]}>{RETURN_STATUS_LABELS[request.status]}</AdminBadge>
            </Td>
            <Td className="whitespace-nowrap">{formatDateTime(request.createdAt)}</Td>
          </tr>
        ))}
      </AdminTable>
      {selected && (
        <ReturnDetailDrawer
          request={selected}
          busy={action.busy}
          onClose={() => select(null)}
          onApprove={() => void approve(selected)}
          onReject={() => openDialog("reject")}
          onReceive={() => openDialog("receive")}
        />
      )}
      {selected && dialog === "reject" && (
        <PromptModal
          title="Từ chối yêu cầu trả hàng"
          options={REJECT_REASONS}
          required
          danger
          busy={action.busy}
          confirmLabel="Từ chối"
          onClose={() => openDialog(null)}
          onConfirm={(note) => void reject(selected, note)}
        />
      )}
      {selected && dialog === "receive" && (
        <ReceiveReturnModal busy={action.busy} onClose={() => openDialog(null)} onConfirm={(input) => void receive(selected, input)} />
      )}
    </div>
  );
}
