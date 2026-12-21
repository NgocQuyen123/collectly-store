"use client";

import { useEffect, useRef } from "react";
import type { ChatMessage } from "@/features/chat/types";
import { formatDateTime } from "@/lib/format";

/** Luồng tin nhắn: tin của khách bên trái, nhân viên bên phải, tin hệ thống ở giữa. */
export function MessageThread({ messages, onLoadOlder }: { messages: ChatMessage[]; onLoadOlder: () => void }) {
  const endRef = useRef<HTMLDivElement>(null);
  const lastId = messages.at(-1)?._id;
  useEffect(() => {
    endRef.current?.scrollIntoView({ block: "end" });
  }, [lastId]);

  return (
    <div className="min-h-0 flex-1 space-y-2 overflow-y-auto bg-[#f6f7f7] p-4">
      {messages.length >= 30 && (
        <button type="button" className="mx-auto block text-[12px] text-[#2271b1] hover:underline" onClick={onLoadOlder}>
          Tải tin cũ hơn
        </button>
      )}
      {messages.map((message) =>
        message.sender === "system" ? (
          <p key={message._id} className="text-center text-[12px] text-[#646970]">
            {message.content}
          </p>
        ) : (
          <div key={message._id} className={`flex ${message.sender === "staff" ? "justify-end" : "justify-start"}`}>
            <div
              className={`max-w-[75%] rounded-[4px] px-3 py-2 ${
                message.sender === "staff" ? "bg-[#2271b1] text-white" : "border border-[#dcdcde] bg-white"
              } ${message.pending ? "opacity-60" : ""}`}
            >
              {message.sender === "staff" && message.senderName && <div className="text-[11px] opacity-80">{message.senderName}</div>}
              {message.content && <p className="whitespace-pre-line break-words">{message.content}</p>}
              {message.images.map((url) => (
                <a key={url} href={url} target="_blank" rel="noreferrer">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={url} alt="Ảnh đính kèm" className="mt-1 max-h-48 rounded-[2px]" />
                </a>
              ))}
              <div className="mt-0.5 text-[10px] opacity-70">
                {message.failed ? "Gửi lỗi" : message.pending ? "Đang gửi…" : formatDateTime(message.createdAt)}
              </div>
            </div>
          </div>
        ),
      )}
      <div ref={endRef} />
    </div>
  );
}
