"use client";

import { useState } from "react";
import { adminPrimaryButtonClassName, adminTextareaClassName } from "../../components/form-styles";

const QUICK_REPLIES = [
  "Chào anh/chị, Collectly có thể hỗ trợ gì ạ?",
  "Anh/chị vui lòng cho em xin mã đơn hàng để kiểm tra ạ.",
  "Cảm ơn anh/chị đã liên hệ. Chúc anh/chị một ngày tốt lành!",
];

/** Ô soạn tin: Enter gửi, Shift+Enter xuống dòng, đính kèm tối đa 4 ảnh, trả lời nhanh. */
export function MessageComposer({ sending, disabled, onSend }: { sending: boolean; disabled: boolean; onSend: (content: string, files: File[]) => Promise<boolean> }) {
  const [text, setText] = useState("");
  const [files, setFiles] = useState<File[]>([]);

  async function submit() {
    if (sending || (!text.trim() && files.length === 0)) return;
    if (await onSend(text.trim(), files)) {
      setText("");
      setFiles([]);
    }
  }

  return (
    <div className="space-y-2 border-t border-[#dcdcde] bg-white p-3">
      <div className="flex flex-wrap gap-1">
        {QUICK_REPLIES.map((reply) => (
          <button key={reply} type="button" className="rounded-full border border-[#dcdcde] px-2 py-0.5 text-[11px] text-[#2271b1] hover:border-[#2271b1]" onClick={() => setText(reply)}>
            {reply.slice(0, 32)}…
          </button>
        ))}
      </div>
      <textarea
        className={`${adminTextareaClassName} min-h-16`}
        placeholder={disabled ? "Hội thoại đã đóng — mở lại để trả lời." : "Nhập tin nhắn…"}
        disabled={disabled}
        value={text}
        maxLength={2000}
        onChange={(event) => setText(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === "Enter" && !event.shiftKey) {
            event.preventDefault();
            void submit();
          }
        }}
      />
      <div className="flex items-center justify-between gap-2 text-[12px]">
        <label className="cursor-pointer text-[#2271b1] hover:underline">
          Đính kèm ảnh{files.length > 0 && ` (${files.length})`}
          <input
            type="file"
            accept="image/png,image/jpeg,image/webp"
            multiple
            hidden
            disabled={disabled}
            onChange={(event) => {
              setFiles(Array.from(event.target.files ?? []).slice(0, 4));
              event.target.value = "";
            }}
          />
        </label>
        <button type="button" className={adminPrimaryButtonClassName} disabled={disabled || sending} onClick={() => void submit()}>
          {sending ? "Đang gửi…" : "Gửi"}
        </button>
      </div>
    </div>
  );
}
