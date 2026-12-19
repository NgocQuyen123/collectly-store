"use client";

import Link from "next/link";
import { formatDate, money } from "@/lib/format";
import { AdminAlert } from "../components/admin-alert";
import { AdminBadge } from "../components/admin-badge";
import { AdminPageHeader } from "../components/admin-page-header";
import { adminSecondaryButtonClassName } from "../components/form-styles";
import { ORDER_STATUS_TEXT, ORDER_STATUS_TONE } from "../orders/order-labels";
import { ConversationList } from "./components/conversation-list";
import { MessageComposer } from "./components/message-composer";
import { MessageThread } from "./components/message-thread";
import { useStaffChat } from "./hooks/useStaffChat";
import { adminOrderPath } from "../orders/api";

/** Chat hỗ trợ khách hàng (UC40). */
export function AdminChat() {
  const chat = useStaffChat();
  const current = chat.current;

  return (
    <div className="w-full">
      <AdminPageHeader title="Chat hỗ trợ" description={chat.list.data ? `${chat.list.data.unread} hội thoại chưa đọc` : undefined} />
      {(chat.list.error || chat.error) && <AdminAlert>{chat.list.error || chat.error}</AdminAlert>}
      <div className="grid h-[calc(100vh-200px)] min-h-[480px] grid-cols-[280px_1fr] border border-[#c3c4c7] bg-white text-[13px] xl:grid-cols-[300px_1fr_280px]">
        <ConversationList
          conversations={chat.list.data?.data ?? []}
          loading={chat.list.loading}
          selectedId={chat.selectedId}
          filters={chat.filters}
          onFilter={chat.setFilter}
          onSelect={chat.select}
        />
        {current ? (
          <section className="flex min-h-0 flex-col">
            <header className="flex items-center justify-between border-b border-[#dcdcde] px-4 py-2.5">
              <strong>{current.conversation.userName}</strong>
              <button type="button" className={adminSecondaryButtonClassName} onClick={() => void chat.toggleStatus()}>
                {current.conversation.status === "open" ? "Đóng hội thoại" : "Mở lại"}
              </button>
            </header>
            <MessageThread messages={current.messages} onLoadOlder={() => void chat.loadOlder()} />
            <MessageComposer sending={chat.sending} disabled={current.conversation.status === "closed"} onSend={chat.send} />
          </section>
        ) : (
          <section className="grid place-items-center text-[#646970]">{chat.selectedId ? "Đang tải…" : "Chọn một hội thoại để bắt đầu."}</section>
        )}
        {current && (
          <aside className="hidden space-y-4 overflow-y-auto border-l border-[#dcdcde] p-4 xl:block">
            <div>
              <h3 className="mb-1 font-semibold">Khách hàng</h3>
              <p>{current.customer?.name ?? current.conversation.userName}</p>
              {current.customer?.email && <p className="text-[#50575e]">{current.customer.email}</p>}
              {current.customer?.phone && <p className="text-[#50575e]">{current.customer.phone}</p>}
            </div>
            <div>
              <h3 className="mb-1 font-semibold">Đơn gần đây</h3>
              {current.orders.length === 0 && <p className="text-[#646970]">Chưa có đơn hàng.</p>}
              <ul className="space-y-2">
                {current.orders.map((order) => (
                  <li key={order._id} className="border border-[#f0f0f1] p-2">
                    <Link href={adminOrderPath(order._id)} className="font-semibold text-[#2271b1] hover:underline">
                      {order.code ?? order._id.slice(-8)}
                    </Link>
                    <div className="text-[12px] text-[#646970]">
                      {formatDate(order.createdAt)} · {money.format(order.totalPrice)}
                    </div>
                    <AdminBadge tone={ORDER_STATUS_TONE[order.status]}>{ORDER_STATUS_TEXT[order.status]}</AdminBadge>
                  </li>
                ))}
              </ul>
            </div>
          </aside>
        )}
      </div>
    </div>
  );
}
