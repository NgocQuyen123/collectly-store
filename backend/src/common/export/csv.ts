const BOM = '\uFEFF';

function cellText(value: unknown) {
  if (value === null || value === undefined) return '';
  if (value instanceof Date) return value.toISOString();
  if (typeof value === 'string') return value;
  if (typeof value === 'number' || typeof value === 'boolean')
    return `${value}`;
  return JSON.stringify(value) ?? '';
}

/** Tạo file CSV (UTF-8 có BOM để Excel đọc đúng tiếng Việt). */
export function toCsv(headers: string[], rows: unknown[][]) {
  const escape = (value: unknown) => {
    const text = cellText(value);
    return /[",\n\r;]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
  };
  const lines = [headers, ...rows].map((row) => row.map(escape).join(','));
  return `${BOM}${lines.join('\r\n')}`;
}
