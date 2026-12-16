export function escapeHtml(value: string) {
  return value.replace(
    /[&<>"']/g,
    (character) =>
      ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#39;',
      })[character] ?? character,
  );
}

/** Khung HTML chung cho email gửi khách. `bodyHtml` phải đã được escape. */
export function emailLayout(title: string, bodyHtml: string) {
  return `<div style="font-family:-apple-system,Segoe UI,Arial,sans-serif;max-width:560px;margin:auto;color:#1d1d1f"><h2 style="font-weight:600">${escapeHtml(title)}</h2>${bodyHtml}<p style="color:#6e6e73;font-size:12px;margin-top:32px">Collectly Store</p></div>`;
}
