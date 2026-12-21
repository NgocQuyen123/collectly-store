import { deflateRawSync } from 'node:zlib';
import { toXlsx } from './xlsx';
import { readXlsx } from './xlsx-reader';

/** Zip tối giản nén deflate (giống file Excel thật) để thử nhánh giải nén. */
function deflatedZip(files: Record<string, string>) {
  const locals: Buffer[] = [];
  const centrals: Buffer[] = [];
  let offset = 0;
  for (const [fileName, content] of Object.entries(files)) {
    const name = Buffer.from(fileName, 'utf8');
    const raw = Buffer.from(content, 'utf8');
    const data = deflateRawSync(raw);
    const local = Buffer.alloc(30);
    local.writeUInt32LE(0x04034b50, 0);
    local.writeUInt16LE(8, 8);
    local.writeUInt32LE(data.length, 18);
    local.writeUInt32LE(raw.length, 22);
    local.writeUInt16LE(name.length, 26);
    locals.push(local, name, data);
    const central = Buffer.alloc(46);
    central.writeUInt32LE(0x02014b50, 0);
    central.writeUInt16LE(8, 10);
    central.writeUInt32LE(data.length, 20);
    central.writeUInt32LE(raw.length, 24);
    central.writeUInt16LE(name.length, 28);
    central.writeUInt32LE(offset, 42);
    centrals.push(central, name);
    offset += 30 + name.length + data.length;
  }
  const size = centrals.reduce((sum, part) => sum + part.length, 0);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0);
  end.writeUInt16LE(Object.keys(files).length, 8);
  end.writeUInt16LE(Object.keys(files).length, 10);
  end.writeUInt32LE(size, 12);
  end.writeUInt32LE(offset, 16);
  return Buffer.concat([...locals, ...centrals, end]);
}

describe('readXlsx', () => {
  it('đọc lại file do toXlsx tạo (chuỗi inline, số, ô trống)', () => {
    const file = toXlsx(
      ['SKU', 'Tên', 'Giá bán'],
      [
        ['IP15-BLK', 'iPhone 15 <Đen> & "Pro"', 20_000_000],
        ['AP2', '', 5_990_000],
      ],
    );
    expect(readXlsx(file)).toEqual([
      ['SKU', 'Tên', 'Giá bán'],
      ['IP15-BLK', 'iPhone 15 <Đen> & "Pro"', '20000000'],
      ['AP2', '', '5990000'],
    ]);
  });

  it('đọc file nén deflate có sharedStrings, rich text và cột bị bỏ qua', () => {
    const file = deflatedZip({
      'xl/workbook.xml':
        '<workbook xmlns:r="r"><sheets><sheet name="Data" sheetId="1" r:id="rId7"/></sheets></workbook>',
      'xl/_rels/workbook.xml.rels':
        '<Relationships><Relationship Id="rId7" Target="worksheets/data.xml"/></Relationships>',
      'xl/sharedStrings.xml':
        '<sst><si><t>SKU</t></si><si><r><t>Tồn</t></r><r><t xml:space="preserve"> kho</t></r></si><si><t>A&amp;B</t></si></sst>',
      'xl/worksheets/data.xml':
        '<worksheet><sheetData><row r="1"><c r="A1" t="s"><v>0</v></c><c r="C1" t="s"><v>1</v></c></row><row r="3"><c r="A3" t="s"><v>2</v></c><c r="C3"><v>12</v></c></row></sheetData></worksheet>',
    });
    expect(readXlsx(file)).toEqual([
      ['SKU', '', 'Tồn kho'],
      [],
      ['A&B', '', '12'],
    ]);
  });

  it('báo lỗi khi không phải file xlsx', () => {
    expect(() => readXlsx(Buffer.from('hello'))).toThrow();
  });
});
