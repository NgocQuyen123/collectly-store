/** Tiện ích danh sách tin nhắn dùng chung cho chat khách hàng và chat nhân viên. */

type MessageLike = { _id: string; clientId?: string; createdAt: string };

/** Thêm tin vào danh sách, bỏ trùng theo _id / clientId, giữ thứ tự thời gian. */
export function mergeMessages<T extends MessageLike>(current: T[], incoming: T[]) {
  const result = [...current];
  for (const message of incoming) {
    const index = result.findIndex(
      (item) => item._id === message._id || (!!message.clientId && item.clientId === message.clientId),
    );
    if (index >= 0) result[index] = message;
    else result.push(message);
  }
  return result.sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
}

/** Mã tạm phía client để chống gửi trùng khi mạng chập chờn. */
export const newClientId = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
