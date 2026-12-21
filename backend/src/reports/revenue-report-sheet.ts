import {
  buildXlsx,
  XS,
  type XlsxCell,
  type XlsxSheet,
} from '../common/export/xlsx';
import type { RevenueReport } from './revenue-report.service';

const WIDTHS = [14, 24, 16, 16, 18, 20]; // A..F
const COLS = WIDTHS.length;

const day = (value: string) =>
  /^\d{4}-\d{2}-\d{2}/.test(value)
    ? value.slice(0, 10).split('-').reverse().join('/')
    : value;
const percent = (part: number, total: number) =>
  total ? `${((part / total) * 100).toFixed(1)}%` : '0%';

/** Bảng tính "Báo cáo doanh thu": cùng bố cục với bản in/PDF (mẫu BC-DT-01). */
export function revenueReportXlsx(
  report: RevenueReport,
  from: string,
  to: string,
) {
  const rows: (XlsxCell[] | null)[] = [];
  const merges: string[] = [];
  const heights: Record<number, number> = {};

  /** Thêm một dòng; mỗi phần tử là ô (hoặc ô gộp `span` cột). Trả về số dòng (từ 1). */
  const push = (cells: (XlsxCell & { span?: number })[], height?: number) => {
    const line: XlsxCell[] = [];
    const r = rows.length + 1;
    for (const cell of cells) {
      const start = line.length;
      line.push({ v: cell.v, s: cell.s });
      for (let i = 1; i < (cell.span ?? 1); i += 1) line.push({ s: cell.s });
      if (cell.span && cell.span > 1) {
        const a = String.fromCharCode(65 + start);
        const b = String.fromCharCode(65 + start + cell.span - 1);
        merges.push(`${a}${r}:${b}${r}`);
      }
    }
    while (line.length < COLS) line.push({});
    rows.push(line);
    if (height) heights[r] = height;
    return r;
  };
  const blank = () => rows.push(null);
  const full = (v: string, s: number, height?: number) =>
    push([{ v, s, span: COLS }], height);

  const { store, kpis: k } = report;
  const printed = new Date(report.generatedAt);

  // Đầu trang cửa hàng + thông tin mẫu
  const left = [
    store.name,
    store.address,
    store.taxCode ? `MST: ${store.taxCode}` : '',
    store.phone ? `Điện thoại: ${store.phone}` : '',
  ].filter(Boolean);
  const right = [
    'Mẫu: BC-DT-01',
    `Ngày lập: ${printed.toLocaleDateString('vi-VN')}`,
  ];
  left.forEach((text, index) =>
    push(
      [
        { v: text, s: index === 0 ? XS.storeName : XS.plain, span: 3 },
        { v: right[index] ?? '', s: XS.plainRight, span: 3 },
      ],
      index === 0 ? 20 : undefined,
    ),
  );
  blank();
  full('BÁO CÁO DOANH THU', XS.title, 30);
  full(`Từ ngày ${day(from)} đến ngày ${day(to)}`, XS.subtitle);
  blank();

  // I. Tổng hợp chỉ tiêu
  full('I. TỔNG HỢP CHỈ TIÊU', XS.section, 20);
  push(
    [
      { v: 'STT', s: XS.tableHead },
      { v: 'Chỉ tiêu', s: XS.tableHead, span: 4 },
      { v: 'Giá trị', s: XS.tableHead },
    ],
    22,
  );
  const change =
    k.revenueChange === null
      ? '—'
      : `${k.revenueChange >= 0 ? '▲' : '▼'} ${Math.abs(k.revenueChange)}%`;
  const kpiRows: [string, XlsxCell][] = [
    ['Tổng số đơn hàng phát sinh', { v: k.totalOrders, s: XS.number }],
    [
      'Số đơn đã thanh toán (tính doanh thu)',
      { v: k.paidOrders, s: XS.number },
    ],
    ['Số đơn huỷ / hoàn', { v: k.cancelledOrders, s: XS.number }],
    ['Tổng giá trị hàng hoá (tạm tính)', { v: k.subtotal, s: XS.money }],
    ['Trừ: giảm giá, khuyến mãi', { v: k.discount, s: XS.money }],
    ['Cộng: phí vận chuyển thu của khách', { v: k.shippingFee, s: XS.money }],
    ['DOANH THU THỰC THU', { v: k.revenue, s: XS.moneyBold }],
    ['Giá trị trung bình mỗi đơn', { v: k.averageOrderValue, s: XS.money }],
    ['Doanh thu kỳ trước (cùng độ dài)', { v: k.previousRevenue, s: XS.money }],
    ['Tăng / giảm so với kỳ trước', { v: change, s: XS.textRight }],
    ['Doanh thu hàng hoá (sau giảm giá)', { v: k.goodsRevenue, s: XS.money }],
    ['Trừ: giá vốn hàng bán', { v: k.cost, s: XS.money }],
    ['LÃI GỘP', { v: k.grossProfit, s: XS.moneyBold }],
    ['Biên lãi gộp', { v: `${k.margin}%`, s: XS.textRight }],
  ];
  kpiRows.forEach(([label, value], index) => {
    const strong = label === 'DOANH THU THỰC THU' || label === 'LÃI GỘP';
    push([
      { v: index + 1, s: XS.center },
      { v: label, s: strong ? XS.totalText : XS.text, span: 4 },
      value,
    ]);
  });
  full(
    'Doanh thu thực thu = đơn đã thanh toán (chuyển khoản đã nhận hoặc COD đã giao), không tính đơn huỷ / hoàn; đơn tính theo ngày đặt. Đơn vị: VND.',
    XS.note,
    28,
  );
  blank();

  // II. Theo phương thức thanh toán
  full('II. DOANH THU THEO PHƯƠNG THỨC THANH TOÁN', XS.section, 20);
  push(
    [
      { v: 'Phương thức', s: XS.tableHead, span: 3 },
      { v: 'Số đơn', s: XS.tableHead },
      { v: 'Doanh thu (đ)', s: XS.tableHead },
      { v: 'Tỷ trọng', s: XS.tableHead },
    ],
    22,
  );
  for (const row of report.byMethod)
    push([
      { v: row.method, s: XS.text, span: 3 },
      { v: row.orders, s: XS.center },
      { v: row.revenue, s: XS.number },
      { v: percent(row.revenue, k.revenue), s: XS.center },
    ]);
  push([
    { v: 'Cộng', s: XS.totalText, span: 3 },
    { v: k.paidOrders, s: XS.totalCenter },
    { v: k.revenue, s: XS.totalNumber },
    { v: '100%', s: XS.totalCenter },
  ]);
  blank();

  // III. Theo ngày
  full('III. DOANH THU THEO NGÀY', XS.section, 20);
  push(
    [
      'Ngày',
      'Số đơn',
      'Tạm tính (đ)',
      'Giảm giá (đ)',
      'Phí ship (đ)',
      'Doanh thu (đ)',
    ].map((v) => ({ v, s: XS.tableHead })),
    22,
  );
  for (const row of report.daily)
    push([
      { v: day(row.date), s: XS.center },
      { v: row.orders, s: XS.center },
      { v: row.subtotal, s: XS.number },
      { v: row.discount, s: XS.number },
      { v: row.shippingFee, s: XS.number },
      { v: row.revenue, s: XS.number },
    ]);
  push([
    { v: 'Tổng cộng', s: XS.totalCenter },
    { v: k.paidOrders, s: XS.totalCenter },
    { v: k.subtotal, s: XS.totalNumber },
    { v: k.discount, s: XS.totalNumber },
    { v: k.shippingFee, s: XS.totalNumber },
    { v: k.revenue, s: XS.totalNumber },
  ]);
  blank();

  // IV. Top sản phẩm
  full(
    `IV. TOP ${report.topProducts.length} SẢN PHẨM BÁN CHẠY`,
    XS.section,
    20,
  );
  push(
    [
      { v: 'STT', s: XS.tableHead },
      { v: 'Sản phẩm', s: XS.tableHead, span: 3 },
      { v: 'Số lượng', s: XS.tableHead },
      { v: 'Doanh thu (đ)', s: XS.tableHead },
    ],
    22,
  );
  report.topProducts.forEach((row, index) =>
    push([
      { v: index + 1, s: XS.center },
      { v: row.name, s: XS.text, span: 3 },
      { v: row.quantity, s: XS.center },
      { v: row.revenue, s: XS.number },
    ]),
  );
  blank();

  // Chữ ký
  push([
    {
      v: `Ngày ${printed.getDate()} tháng ${printed.getMonth() + 1} năm ${printed.getFullYear()}`,
      s: XS.plainRight,
      span: COLS,
    },
  ]);
  push([
    { v: 'Người lập báo cáo', s: XS.signTitle, span: 2 },
    { v: 'Kế toán', s: XS.signTitle, span: 2 },
    { v: 'Chủ cửa hàng', s: XS.signTitle, span: 2 },
  ]);
  const hint = push([
    { v: '(Ký, ghi rõ họ tên)', s: XS.signHint, span: 2 },
    { v: '(Ký, ghi rõ họ tên)', s: XS.signHint, span: 2 },
    { v: '(Ký, đóng dấu)', s: XS.signHint, span: 2 },
  ]);
  for (let i = 0; i < 3; i += 1) blank();
  heights[hint + 1] = 20;

  const sheet: XlsxSheet = {
    name: 'Báo cáo doanh thu',
    widths: WIDTHS,
    rows,
    merges,
    heights,
  };
  return buildXlsx(sheet);
}
