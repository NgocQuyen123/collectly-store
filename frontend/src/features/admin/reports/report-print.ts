const escapeHtml = (value: string) =>
  value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/** Mở cửa sổ in với bảng báo cáo; người dùng chọn "Lưu dưới dạng PDF" trong hộp thoại in. */
export function printReport(title: string, headers: string[], rows: (string | number | boolean)[][]) {
  const popup = window.open("", "_blank");
  if (!popup) return false;
  const head = headers.map((header) => `<th>${escapeHtml(header)}</th>`).join("");
  const body = rows
    .map((row) => `<tr>${row.map((cell) => `<td>${escapeHtml(String(cell))}</td>`).join("")}</tr>`)
    .join("");
  popup.document.write(`<!doctype html><html lang="vi"><head><meta charset="utf-8"><title>${escapeHtml(title)}</title>
<style>body{font:12px system-ui,sans-serif;margin:24px}h1{font-size:16px}table{width:100%;border-collapse:collapse}
th,td{border:1px solid #ccc;padding:4px 6px;text-align:left}th{background:#f2f2f2}</style></head>
<body><h1>${escapeHtml(title)}</h1><table><thead><tr>${head}</tr></thead><tbody>${body}</tbody></table></body></html>`);
  popup.document.close();
  popup.focus();
  popup.print();
  return true;
}
