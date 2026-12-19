"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { ChatIcon } from "@/components/ui/icons";
import { Img } from "@/components/ui/img";
import { uploadImage } from "@/lib/api";
import { formatDateTime } from "@/lib/format";
import { useCustomerChat } from "./hooks/useCustomerChat";

/** Bong bóng chat góc phải dưới cho khách đã đăng nhập (UC21). */
export function ChatWidget() {
  const pathname = usePathname();
  return pathname.startsWith("/admin") ? null : <CustomerChatWidget />;
}

function CustomerChatWidget() {
  const chat = useCustomerChat();
  const [text, setText] = useState("");
  const [uploading, setUploading] = useState(false);
  const listRef = useRef<HTMLDivElement>(null);
  const count = chat.messages.length;

  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight });
  }, [count, chat.open]);

  if (!chat.enabled) return null;

  const attach = async (file?: File) => {
    if (!file) return;
    setUploading(true);
    try {
      await chat.send("", [await uploadImage(file)]);
    } finally {
      setUploading(false);
    }
  };

  return (
    <>
      <button
        type="button"
        className="chat-launcher"
        aria-label={chat.open ? "Đóng chat" : "Chat với cửa hàng"}
        onClick={chat.toggle}
      >
        <ChatIcon width={24} height={24} />
        {chat.unread > 0 && <span className="nav-badge">{chat.unread}</span>}
      </button>
      {chat.open && (
        <section className="chat-panel" aria-label="Chat với Apple">
          <header className="chat-header">
            <div>
              <strong>Apple hỗ trợ</strong>
              <span className={`chat-status${chat.online ? " online" : ""}`}>
                {chat.online ? "Đang trực tuyến" : "Ngoài giờ hỗ trợ — sẽ phản hồi sớm"}
              </span>
            </div>
            <button type="button" className="icon-button" aria-label="Đóng" onClick={chat.toggle}>
              ✕
            </button>
          </header>
          <div className="chat-messages" ref={listRef}>
            {chat.hasMore && count > 0 && (
              <button type="button" className="text-link small" onClick={() => void chat.loadOlder()}>
                Xem tin cũ hơn
              </button>
            )}
            {count === 0 && (
              <div className="chat-bubble system">Xin chào! Bạn cần tư vấn sản phẩm hay hỗ trợ đơn hàng?</div>
            )}
            {chat.messages.map((message) => (
              <div
                key={message.clientId ?? message._id}
                className={`chat-bubble ${message.sender === "customer" ? "me" : message.sender === "system" ? "system" : "them"}${message.pending ? " pending" : ""}`}
              >
                {message.content}
                {message.images.map((url) => (
                  <a key={url} href={url} target="_blank" rel="noreferrer">
                    <Img src={url} alt="Ảnh đính kèm" />
                  </a>
                ))}
                <span className="chat-time">
                  {message.failed ? "Gửi lỗi" : message.pending ? "Đang gửi…" : formatDateTime(message.createdAt)}
                </span>
              </div>
            ))}
          </div>
          {chat.error && <p className="field-error" style={{ padding: "0 12px" }}>{chat.error}</p>}
          <form
            className="chat-input"
            onSubmit={(event) => {
              event.preventDefault();
              void chat.send(text);
              setText("");
            }}
          >
            <label className="icon-button" aria-label="Gửi ảnh">
              {uploading ? "…" : "📎"}
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                hidden
                disabled={uploading}
                onChange={(event) => {
                  void attach(event.target.files?.[0]);
                  event.target.value = "";
                }}
              />
            </label>
            <input
              type="text"
              placeholder="Nhập tin nhắn…"
              aria-label="Tin nhắn"
              maxLength={2000}
              value={text}
              onChange={(event) => setText(event.target.value)}
            />
            <button type="submit" className="button button-primary button-small" disabled={!text.trim()}>
              Gửi
            </button>
          </form>
        </section>
      )}
    </>
  );
}
