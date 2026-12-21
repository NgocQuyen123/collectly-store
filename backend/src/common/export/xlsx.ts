/**
 * Tạo file .xlsx tối giản (một sheet) không cần thư viện: gói các phần XML vào zip dạng "stored".
 * Có độ rộng cột theo nội dung, tiêu đề đậm + cố định dòng đầu + bộ lọc, số định dạng #,##0.
 */

const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n += 1) {
    let c = n;
    for (let k = 0; k < 8; k += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    table[n] = c >>> 0;
  }
  return table;
})();

function crc32(data: Buffer) {
  let crc = 0xffffffff;
  for (const byte of data) crc = CRC_TABLE[(crc ^ byte) & 0xff] ^ (crc >>> 8);
  return (crc ^ 0xffffffff) >>> 0;
}

function zip(files: { name: string; data: Buffer }[]) {
  const locals: Buffer[] = [];
  const centrals: Buffer[] = [];
  let offset = 0;
  for (const file of files) {
    const name = Buffer.from(file.name, 'utf8');
    const crc = crc32(file.data);
    const local = Buffer.alloc(30);
    local.writeUInt32LE(0x04034b50, 0);
    local.writeUInt16LE(20, 4); // version needed
    local.writeUInt16LE(0x0800, 6); // tên file UTF-8
    local.writeUInt16LE(0, 8); // stored
    local.writeUInt32LE(crc, 14);
    local.writeUInt32LE(file.data.length, 18);
    local.writeUInt32LE(file.data.length, 22);
    local.writeUInt16LE(name.length, 26);
    locals.push(local, name, file.data);

    const central = Buffer.alloc(46);
    central.writeUInt32LE(0x02014b50, 0);
    central.writeUInt16LE(20, 4);
    central.writeUInt16LE(20, 6);
    central.writeUInt16LE(0x0800, 8);
    central.writeUInt32LE(crc, 16);
    central.writeUInt32LE(file.data.length, 20);
    central.writeUInt32LE(file.data.length, 24);
    central.writeUInt16LE(name.length, 28);
    central.writeUInt32LE(offset, 42);
    centrals.push(central, name);
    offset += 30 + name.length + file.data.length;
  }
  const centralSize = centrals.reduce((sum, part) => sum + part.length, 0);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0);
  end.writeUInt16LE(files.length, 8);
  end.writeUInt16LE(files.length, 10);
  end.writeUInt32LE(centralSize, 12);
  end.writeUInt32LE(offset, 16);
  return Buffer.concat([...locals, ...centrals, end]);
}

const escapeXml = (value: string) =>
  value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    // eslint-disable-next-line no-control-regex
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '');

function columnName(index: number) {
  let name = '';
  for (let n = index + 1; n > 0; n = Math.floor((n - 1) / 26))
    name = String.fromCharCode(65 + ((n - 1) % 26)) + name;
  return name;
}

/** Chỉ số kiểu ô (khớp thứ tự `cellXfs` trong STYLES). */
export const XS = {
  default: 0,
  tableHead: 1,
  text: 2,
  number: 3,
  title: 4,
  subtitle: 5,
  storeName: 6,
  plain: 7,
  plainRight: 8,
  section: 9,
  center: 10,
  totalText: 11,
  totalNumber: 12,
  totalCenter: 13,
  note: 14,
  signTitle: 15,
  signHint: 16,
  money: 17,
  moneyBold: 18,
  textRight: 19,
} as const;

export type XlsxCell = { v?: string | number | null; s?: number };
export type XlsxSheet = {
  name: string;
  /** Độ rộng từng cột (ký tự). */
  widths: number[];
  rows: (XlsxCell[] | null)[];
  /** Ô gộp dạng "A1:C1". */
  merges?: string[];
  /** Chiều cao dòng (điểm) theo số dòng bắt đầu từ 1. */
  heights?: Record<number, number>;
  /** Cố định dòng đầu + bộ lọc (bảng dữ liệu thuần). */
  tableMode?: boolean;
};

const font = (extra: string) => `<font>${extra}<name val="Calibri"/></font>`;
const BORDER = 'borderId="1" applyBorder="1"';
const xf = (
  numFmt: number,
  fontId: number,
  fillId: number,
  border: boolean,
  alignment = '',
) =>
  `<xf numFmtId="${numFmt}" fontId="${fontId}" fillId="${fillId}" ${border ? BORDER : 'borderId="0"'} xfId="0" applyFont="1" applyFill="1" applyNumberFormat="1"${alignment ? ' applyAlignment="1"' : ''}>${alignment ? `<alignment ${alignment}/>` : ''}</xf>`;

const STYLES = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
<numFmts count="1"><numFmt numFmtId="164" formatCode="#,##0&quot; đ&quot;"/></numFmts>
<fonts count="6">${font('<sz val="11"/>')}${font('<b/><sz val="11"/>')}${font('<b/><sz val="16"/>')}${font('<i/><sz val="11"/>')}${font('<b/><sz val="12"/>')}${font('<i/><sz val="9"/><color rgb="FF595959"/>')}</fonts>
<fills count="4"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FFE7E6E6"/></patternFill></fill><fill><patternFill patternType="solid"><fgColor rgb="FFF2F2F2"/></patternFill></fill></fills>
<borders count="2"><border><left/><right/><top/><bottom/><diagonal/></border><border><left style="thin"><color rgb="FF595959"/></left><right style="thin"><color rgb="FF595959"/></right><top style="thin"><color rgb="FF595959"/></top><bottom style="thin"><color rgb="FF595959"/></bottom><diagonal/></border></borders>
<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>
<cellXfs count="20">
${xf(0, 0, 0, false)}
${xf(0, 1, 2, true, 'horizontal="center" vertical="center" wrapText="1"')}
${xf(0, 0, 0, true, 'vertical="center" wrapText="1"')}
${xf(3, 0, 0, true, 'horizontal="right" vertical="center"')}
${xf(0, 2, 0, false, 'horizontal="center" vertical="center"')}
${xf(0, 3, 0, false, 'horizontal="center"')}
${xf(0, 4, 0, false, 'vertical="center"')}
${xf(0, 0, 0, false, 'vertical="center"')}
${xf(0, 0, 0, false, 'horizontal="right" vertical="center"')}
${xf(0, 1, 0, false, 'vertical="center"')}
${xf(0, 0, 0, true, 'horizontal="center" vertical="center"')}
${xf(0, 1, 3, true, 'vertical="center"')}
${xf(3, 1, 3, true, 'horizontal="right" vertical="center"')}
${xf(0, 1, 3, true, 'horizontal="center" vertical="center"')}
${xf(0, 5, 0, false, 'vertical="top" wrapText="1"')}
${xf(0, 1, 0, false, 'horizontal="center"')}
${xf(0, 5, 0, false, 'horizontal="center"')}
${xf(164, 0, 0, true, 'horizontal="right" vertical="center"')}
${xf(164, 1, 3, true, 'horizontal="right" vertical="center"')}
${xf(0, 0, 0, true, 'horizontal="right" vertical="center"')}
</cellXfs>
<cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles>
</styleSheet>`;

export function buildXlsx(sheet: XlsxSheet) {
  const cols = sheet.widths
    .map(
      (width, index) =>
        `<col min="${index + 1}" max="${index + 1}" width="${width}" customWidth="1"/>`,
    )
    .join('');
  const body = sheet.rows
    .map((row, rowIndex) => {
      const r = rowIndex + 1;
      const height = sheet.heights?.[r];
      const attrs = height ? ` ht="${height}" customHeight="1"` : '';
      if (!row) return `<row r="${r}"${attrs}/>`;
      const cells = row
        .map((cell, index) => {
          const ref = `${columnName(index)}${r}`;
          const style = cell.s ?? XS.default;
          if (cell.v === undefined || cell.v === null || cell.v === '')
            return `<c r="${ref}" s="${style}"/>`;
          if (typeof cell.v === 'number' && Number.isFinite(cell.v))
            return `<c r="${ref}" s="${style}"><v>${cell.v}</v></c>`;
          return `<c r="${ref}" s="${style}" t="inlineStr"><is><t xml:space="preserve">${escapeXml(String(cell.v))}</t></is></c>`;
        })
        .join('');
      return `<row r="${r}"${attrs}>${cells}</row>`;
    })
    .join('');
  const merges = sheet.merges?.length
    ? `<mergeCells count="${sheet.merges.length}">${sheet.merges.map((ref) => `<mergeCell ref="${ref}"/>`).join('')}</mergeCells>`
    : '';
  const view = sheet.tableMode
    ? `<sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView>`
    : `<sheetView showGridLines="0" workbookViewId="0"/>`;
  const filter = sheet.tableMode
    ? `<autoFilter ref="A1:${columnName(Math.max(sheet.widths.length - 1, 0))}${sheet.rows.length}"/>`
    : '';
  const sheetXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetPr><pageSetUpPr fitToPage="1"/></sheetPr><sheetViews>${view}</sheetViews><cols>${cols}</cols><sheetData>${body}</sheetData>${filter}${merges}<pageMargins left="0.5" right="0.5" top="0.6" bottom="0.6" header="0.3" footer="0.3"/><pageSetup paperSize="9" orientation="portrait" fitToWidth="1" fitToHeight="0"/></worksheet>`;

  const parts: [string, string][] = [
    [
      '[Content_Types].xml',
      `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/></Types>`,
    ],
    [
      '_rels/.rels',
      `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>`,
    ],
    [
      'xl/workbook.xml',
      `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="${escapeXml(sheet.name).slice(0, 31)}" sheetId="1" r:id="rId1"/></sheets></workbook>`,
    ],
    [
      'xl/_rels/workbook.xml.rels',
      `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`,
    ],
    ['xl/styles.xml', STYLES],
    ['xl/worksheets/sheet1.xml', sheetXml],
  ];
  return zip(
    parts.map(([name, xml]) => ({ name, data: Buffer.from(xml, 'utf8') })),
  );
}

export const XLSX_TYPE =
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';

/** Bảng dữ liệu thuần (một dòng tiêu đề + các dòng dữ liệu) — dùng cho các báo cáo dạng danh sách. */
export function toXlsx(
  headers: string[],
  rows: unknown[][],
  sheetName = 'Báo cáo',
) {
  const text = (value: unknown) => {
    if (value === null || value === undefined) return '';
    if (value instanceof Date) return value.toISOString();
    if (typeof value === 'string') return value;
    if (typeof value === 'number' || typeof value === 'boolean')
      return `${value}`;
    return JSON.stringify(value) ?? '';
  };
  const widths = headers.map((header) => header.length + 4);
  rows.forEach((row) =>
    row.forEach((cell, index) => {
      widths[index] = Math.max(widths[index] ?? 10, text(cell).length + 2);
    }),
  );
  return buildXlsx({
    name: sheetName,
    tableMode: true,
    widths: widths.map((width) => Math.min(Math.max(width, 10), 50)),
    heights: { 1: 22 },
    rows: [
      headers.map((header) => ({ v: header, s: XS.tableHead })),
      ...rows.map((row) =>
        row.map((cell) =>
          typeof cell === 'number' && Number.isFinite(cell)
            ? { v: cell, s: XS.number }
            : { v: text(cell), s: XS.text },
        ),
      ),
    ],
  });
}
