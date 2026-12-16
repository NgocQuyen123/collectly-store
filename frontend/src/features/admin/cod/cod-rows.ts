import type { CodRow } from "./types";

/**
 * Đọc bảng kê dán vào: mỗi dòng "mã vận đơn (hoặc mã đơn), số tiền", ngăn bằng tab, dấu phẩy, chấm phẩy hoặc khoảng trắng.
 * Số tiền là VND nguyên ("1.200.000" hợp lệ); dòng có phần thập phân bị coi là lỗi để không nhân nhầm 100 lần.
 */
export function parseCodRows(text: string) {
  const rows: CodRow[] = [];
  const invalid: string[] = [];
  for (const line of text.split("\n").map((value) => value.trim())) {
    if (!line) continue;
    const match = line.match(/^([^\s,;]+)[\s,;]+(\d{1,3}(?:([.,])\d{3})(?:\3\d{3})*|\d+)\s*(?:đ|VND)?$/i);
    if (match) rows.push({ key: match[1], amount: Number(match[2].replace(/[.,]/g, "")) });
    else invalid.push(line);
  }
  return { rows, invalid };
}
