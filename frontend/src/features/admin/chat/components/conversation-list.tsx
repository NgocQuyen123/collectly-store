import type { Conversation } from "@/features/chat/types";
import { timeAgo } from "@/lib/format";
import { adminFieldClassName } from "../../components/form-styles";

type Props = {
  conversations: Conversation[];
  loading: boolean;
  selectedId: string;
  filters: { status: string; search: string; unread: string };
  onFilter: (patch: Partial<Props["filters"]>) => void;
  onSelect: (id: string) => void;
};

/** Cột trái: lọc + danh sách hội thoại (in đậm khi có tin chưa đọc). */
export function ConversationList({ conversations, loading, selectedId, filters, onFilter, onSelect }: Props) {
  return (
    <aside className="flex min-h-0 flex-col border-r border-[#dcdcde]">
      <div className="space-y-2 border-b border-[#dcdcde] p-3">
        <input
          className={adminFieldClassName}
          placeholder="Tìm theo tên khách…"
          defaultValue={filters.search}
          onKeyDown={(event) => {
            if (event.key === "Enter") onFilter({ search: event.currentTarget.value.trim() });
          }}
        />
        <div className="flex gap-2 text-[12px]">
          <select className={`${adminFieldClassName} h-8`} aria-label="Trạng thái" value={filters.status} onChange={(event) => onFilter({ status: event.target.value })}>
            <option value="open">Đang mở</option>
            <option value="closed">Đã đóng</option>
            <option value="">Tất cả</option>
          </select>
          <label className="flex shrink-0 items-center gap-1">
            <input type="checkbox" checked={filters.unread === "true"} onChange={(event) => onFilter({ unread: event.target.checked ? "true" : "" })} />
            Chưa đọc
          </label>
        </div>
      </div>
      <ul className="min-h-0 flex-1 overflow-y-auto">
        {loading && conversations.length === 0 && <li className="p-3 text-[#646970]">Đang tải…</li>}
        {!loading && conversations.length === 0 && <li className="p-3 text-[#646970]">Không có hội thoại.</li>}
        {conversations.map((conversation) => (
          <li key={conversation._id}>
            <button
              type="button"
              onClick={() => onSelect(conversation._id)}
              className={`w-full border-b border-[#f0f0f1] px-3 py-2.5 text-left hover:bg-[#f6f7f7] ${
                conversation._id === selectedId ? "border-l-4 border-l-[#2271b1] bg-[#f0f6fc]" : ""
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className={conversation.unreadForStaff ? "font-semibold" : ""}>{conversation.userName}</span>
                {conversation.lastMessageAt && <span className="shrink-0 text-[11px] text-[#646970]">{timeAgo(conversation.lastMessageAt)}</span>}
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="truncate text-[12px] text-[#646970]">{conversation.lastMessage ?? "—"}</span>
                {conversation.unreadForStaff > 0 && (
                  <span className="rounded-full bg-[#d63638] px-1.5 text-[11px] font-semibold text-white">{conversation.unreadForStaff}</span>
                )}
              </div>
            </button>
          </li>
        ))}
      </ul>
    </aside>
  );
}
