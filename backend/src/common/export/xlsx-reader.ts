import { inflateRawSync } from 'node:zlib';

/**
 * Đọc sheet đầu tiên của file .xlsx thành mảng dòng (mỗi ô là chuỗi), không cần thư viện:
 * giải nén zip (stored / deflate bằng zlib của Node), đọc sharedStrings + worksheet.
 * Đủ cho file nhập liệu do Excel / Google Sheets / LibreOffice / chính hệ thống xuất ra.
 */

const MAX_ENTRY_BYTES = 20 * 1024 * 1024;

function unzip(buffer: Buffer) {
  // Tìm "end of central directory" từ cuối file.
  let end = -1;
  for (
    let i = buffer.length - 22;
    i >= Math.max(0, buffer.length - 65_557);
    i -= 1
  ) {
    if (buffer.readUInt32LE(i) === 0x06054b50) {
      end = i;
      break;
    }
  }
  if (end < 0) throw new Error('File không phải định dạng .xlsx hợp lệ');
  const count = buffer.readUInt16LE(end + 10);
  let offset = buffer.readUInt32LE(end + 16);
  const files = new Map<string, Buffer>();
  for (let index = 0; index < count; index += 1) {
    if (buffer.readUInt32LE(offset) !== 0x02014b50)
      throw new Error('File .xlsx bị hỏng');
    const method = buffer.readUInt16LE(offset + 10);
    const compressedSize = buffer.readUInt32LE(offset + 20);
    const nameLength = buffer.readUInt16LE(offset + 28);
    const extraLength = buffer.readUInt16LE(offset + 30);
    const commentLength = buffer.readUInt16LE(offset + 32);
    const localOffset = buffer.readUInt32LE(offset + 42);
    const name = buffer.toString('utf8', offset + 46, offset + 46 + nameLength);
    offset += 46 + nameLength + extraLength + commentLength;

    const localNameLength = buffer.readUInt16LE(localOffset + 26);
    const localExtraLength = buffer.readUInt16LE(localOffset + 28);
    const start = localOffset + 30 + localNameLength + localExtraLength;
    const raw = buffer.subarray(start, start + compressedSize);
    if (method === 0) files.set(name, raw);
    else if (method === 8)
      files.set(
        name,
        inflateRawSync(raw, { maxOutputLength: MAX_ENTRY_BYTES }),
      );
    // Phần khác (ảnh, macro nén kiểu lạ) không cần cho dữ liệu bảng → bỏ qua.
  }
  return files;
}

const decodeXml = (value: string) =>
  value
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&#(\d+);/g, (_, code: string) =>
      String.fromCodePoint(Number(code)),
    )
    .replace(/&#x([0-9a-f]+);/gi, (_, code: string) =>
      String.fromCodePoint(parseInt(code, 16)),
    )
    .replace(/&amp;/g, '&');

/** Nối mọi `<t>` trong một chuỗi (rich text có nhiều đoạn `<r><t>`). */
const textOf = (xml: string) =>
  [...xml.matchAll(/<t(?:\s[^>]*)?>([\s\S]*?)<\/t>/g)]
    .map((match) => decodeXml(match[1]))
    .join('');

function columnIndex(ref: string) {
  const letters = /^[A-Z]+/.exec(ref)?.[0] ?? 'A';
  let index = 0;
  for (const letter of letters)
    index = index * 26 + (letter.charCodeAt(0) - 64);
  return index - 1;
}

/** Đường dẫn worksheet của sheet đầu tiên theo workbook.xml + rels (mặc định sheet1.xml). */
function firstSheetPath(files: Map<string, Buffer>) {
  const workbook = files.get('xl/workbook.xml')?.toString('utf8') ?? '';
  const rels = files.get('xl/_rels/workbook.xml.rels')?.toString('utf8') ?? '';
  const relId = /<sheet\b[^>]*\br:id="([^"]+)"/.exec(workbook)?.[1];
  if (relId) {
    const relationship = [...rels.matchAll(/<Relationship\b[^>]*>/g)]
      .map((match) => match[0])
      .find((tag) => tag.includes(`Id="${relId}"`));
    const target = relationship && /Target="([^"]+)"/.exec(relationship)?.[1];
    if (target)
      return target.startsWith('/')
        ? target.slice(1)
        : `xl/${target.replace(/^\.\//, '')}`;
  }
  return 'xl/worksheets/sheet1.xml';
}

export function readXlsx(buffer: Buffer): string[][] {
  const files = unzip(buffer);
  const sharedXml = files.get('xl/sharedStrings.xml')?.toString('utf8') ?? '';
  const shared = [...sharedXml.matchAll(/<si>([\s\S]*?)<\/si>/g)].map((match) =>
    textOf(match[1]),
  );
  const sheet = files.get(firstSheetPath(files))?.toString('utf8');
  if (!sheet) throw new Error('Không tìm thấy sheet dữ liệu trong file');

  const rows: string[][] = [];
  for (const rowMatch of sheet.matchAll(
    /<row\b([^>]*?)(?:\/>|>([\s\S]*?)<\/row>)/g,
  )) {
    const rowNumber = Number(
      /\br="(\d+)"/.exec(rowMatch[1])?.[1] ?? rows.length + 1,
    );
    const cells: string[] = [];
    const body = rowMatch[2] ?? '';
    for (const cellMatch of body.matchAll(
      /<c\b([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g,
    )) {
      const attrs = cellMatch[1];
      const inner = cellMatch[2] ?? '';
      const ref = /\br="([A-Z]+\d+)"/.exec(attrs)?.[1];
      const column = ref ? columnIndex(ref) : cells.length;
      const type = /\bt="([^"]+)"/.exec(attrs)?.[1];
      const value = /<v>([\s\S]*?)<\/v>/.exec(inner)?.[1];
      let text = '';
      if (type === 's') text = shared[Number(value)] ?? '';
      else if (type === 'inlineStr') text = textOf(inner);
      else if (type === 'b') text = value === '1' ? 'TRUE' : 'FALSE';
      else if (value !== undefined) text = decodeXml(value);
      cells[column] = text.trim();
    }
    rows[rowNumber - 1] = Array.from(cells, (cell) => cell ?? '');
  }
  return Array.from(rows, (row) => row ?? []);
}
