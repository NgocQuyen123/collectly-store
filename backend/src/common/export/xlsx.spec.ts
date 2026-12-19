import { buildXlsx, toXlsx, XS } from './xlsx';

describe('toXlsx', () => {
  it('creates a zip with the workbook parts and escapes text', () => {
    const buffer = toXlsx(
      ['Ngày', 'Doanh thu'],
      [
        ['2026-12-19', 63000],
        ['a<b&c', 1],
      ],
    );
    expect(buffer.readUInt32LE(0)).toBe(0x04034b50);
    const text = buffer.toString('latin1');
    expect(text).toContain('xl/worksheets/sheet1.xml');
    expect(text).toContain('xl/styles.xml');
    expect(text).toContain('a&lt;b&amp;c');
    expect(text).toContain('<v>63000</v>');
  });
});

describe('buildXlsx', () => {
  it('writes merged cells and keeps style indexes', () => {
    const buffer = buildXlsx({
      name: 'Test',
      widths: [10, 10],
      rows: [[{ v: 'Tiêu đề', s: XS.title }, { s: XS.title }]],
      merges: ['A1:B1'],
    });
    const text = buffer.toString('latin1');
    expect(text).toContain('<mergeCell ref="A1:B1"/>');
    expect(text).toContain('cellStyles');
  });
});
