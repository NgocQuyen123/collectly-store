/** Giờ làm việc của bộ phận hỗ trợ theo giờ Việt Nam (UTC+7) — hàm thuần. */
export function isWithinSupportHours(
  now: Date,
  openHour: number,
  closeHour: number,
) {
  const hour = (now.getUTCHours() + 7) % 24;
  return openHour <= closeHour
    ? hour >= openHour && hour < closeHour
    : hour >= openHour || hour < closeHour;
}

/** Tự động trả lời tối đa một lần mỗi 30 phút cho một cuộc trò chuyện. */
export function shouldAutoReply(
  lastAutoReplyAt: Date | undefined,
  now: Date,
  intervalMs = 30 * 60_000,
) {
  return (
    !lastAutoReplyAt || now.getTime() - lastAutoReplyAt.getTime() >= intervalMs
  );
}
