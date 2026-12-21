/** Sự kiện yêu cầu mở khung chat hỗ trợ từ nơi khác trong trang (nút "Hỏi Chuyên Gia"...). */
export const OPEN_CHAT_EVENT = "collectly-open-chat";

export function requestOpenChat() {
  window.dispatchEvent(new Event(OPEN_CHAT_EVENT));
}
