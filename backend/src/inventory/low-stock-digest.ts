import { emailLayout, escapeHtml } from '../common/mail/email-layout';

export type LowStockItem = { name: string; sku: string; stock: number };

const NOTIFICATION_LINES = 4;

const lineOf = (item: LowStockItem) =>
  `${item.name} (${item.sku}) — ${item.stock > 0 ? `còn ${item.stock}` : 'hết hàng'}`;

/**
 * Nội dung bản tóm tắt các phiên bản đang sắp hết / hết hàng.
 * `items` là phần đầu danh sách (đã sắp theo tồn tăng dần), `total` là tổng số phiên bản thấp.
 */
export function buildLowStockDigest(
  items: LowStockItem[],
  total: number,
  threshold: number,
) {
  const title = `Tồn kho thấp: ${total} phiên bản`;
  const lines = items.map(lineOf);
  const rest = total - items.length;
  const more = rest > 0 ? `…và ${rest} phiên bản khác.` : '';
  const intro = `${total} phiên bản có tồn kho ≤ ${threshold}:`;
  const shown = lines.slice(0, NOTIFICATION_LINES);
  const body = [
    `${intro} ${shown.join('; ')}${total > shown.length ? '…' : ''}`,
  ].join('');
  const text = [intro, ...lines.map((line) => `- ${line}`), more]
    .filter(Boolean)
    .join('\n');
  const html = emailLayout(
    title,
    `<p>${escapeHtml(intro)}</p><ul>${lines
      .map((line) => `<li>${escapeHtml(line)}</li>`)
      .join('')}</ul>${more ? `<p>${escapeHtml(more)}</p>` : ''}`,
  );
  return { title, body, text, html };
}
