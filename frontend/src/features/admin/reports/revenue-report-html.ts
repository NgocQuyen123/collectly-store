export type RevenueReport = {
  store: { name: string; taxCode: string; address: string; phone: string };
  generatedAt: string;
  kpis: {
    totalOrders: number;
    paidOrders: number;
    cancelledOrders: number;
    subtotal: number;
    discount: number;
    shippingFee: number;
    revenue: number;
    averageOrderValue: number;
    previousRevenue: number;
    revenueChange: number | null;
    goodsRevenue: number;
    cost: number;
    grossProfit: number;
    margin: number;
    missingCostItems: number;
  };
  byMethod: { method: string; orders: number; revenue: number }[];
  daily: { date: string; orders: number; subtotal: number; discount: number; shippingFee: number; revenue: number }[];
  topProducts: { name: string; quantity: number; revenue: number }[];
};

const esc = (value: string) => value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const num = (value: number) => value.toLocaleString("vi-VN");
const day = (iso: string) => iso.split("-").reverse().join("/"); // YYYY-MM-DD → DD/MM/YYYY
const percent = (part: number, total: number) => (total ? `${((part / total) * 100).toFixed(1)}%` : "0%");

const STYLE = `
@page{size:A4;margin:14mm}
*{box-sizing:border-box}
body{font:12px/1.5 "Times New Roman",Times,serif;color:#111;margin:0;padding:24px;background:#fff}
.head{display:flex;justify-content:space-between;gap:16px;border-bottom:2px solid #111;padding-bottom:8px}
.head h2{margin:0;font-size:15px;text-transform:uppercase}
.head p{margin:0}
.right{text-align:right}
h1{text-align:center;font-size:20px;margin:18px 0 2px;text-transform:uppercase;letter-spacing:.5px}
.period{text-align:center;margin:0 0 16px;font-style:italic}
h3{font-size:13px;margin:18px 0 6px;text-transform:uppercase}
table{width:100%;border-collapse:collapse;margin-bottom:4px}
th,td{border:1px solid #444;padding:4px 6px}
th{background:#eee;text-align:center}
td.n{text-align:right;white-space:nowrap}
td.c{text-align:center}
tr.total td{font-weight:bold;background:#f6f6f6}
.up{color:#0a7a2f}.down{color:#b3261e}
.note{font-size:11px;color:#555;margin:4px 0 0}
.sign{display:flex;justify-content:space-around;margin-top:36px;text-align:center}
.sign div{min-width:150px}.sign em{display:block;margin-bottom:56px;font-size:11px;color:#555}
tr{page-break-inside:avoid}
`;

/** Mẫu "Báo cáo doanh thu" in A4: đầu trang cửa hàng, chỉ tiêu tổng hợp, theo phương thức, theo ngày, top sản phẩm, chữ ký. */
export function revenueReportHtml(report: RevenueReport, from: string, to: string) {
  const { store, kpis: k } = report;
  const printed = new Date(report.generatedAt);
  const change =
    k.revenueChange === null
      ? "—"
      : `<span class="${k.revenueChange >= 0 ? "up" : "down"}">${k.revenueChange >= 0 ? "▲" : "▼"} ${Math.abs(k.revenueChange)}%</span>`;

  const summary: [string, string][] = [
    ["Tổng số đơn hàng phát sinh", num(k.totalOrders)],
    ["Số đơn đã thanh toán (tính doanh thu)", num(k.paidOrders)],
    ["Số đơn huỷ / hoàn", num(k.cancelledOrders)],
    ["Tổng giá trị hàng hoá (tạm tính)", `${num(k.subtotal)} đ`],
    ["Trừ: giảm giá, khuyến mãi", `${num(k.discount)} đ`],
    ["Cộng: phí vận chuyển thu của khách", `${num(k.shippingFee)} đ`],
    ["DOANH THU THỰC THU", `<b>${num(k.revenue)} đ</b>`],
    ["Giá trị trung bình mỗi đơn", `${num(k.averageOrderValue)} đ`],
    ["Doanh thu kỳ trước (cùng độ dài)", `${num(k.previousRevenue)} đ`],
    ["Tăng / giảm so với kỳ trước", change],
    ["Doanh thu hàng hoá (sau giảm giá)", `${num(k.goodsRevenue)} đ`],
    ["Trừ: giá vốn hàng bán", `${num(k.cost)} đ`],
    ["LÃI GỘP", `<b>${num(k.grossProfit)} đ</b>`],
    ["Biên lãi gộp", `${k.margin}%`],
  ];
  const sumRows = summary
    .map(
      ([label, value], index) =>
        `<tr><td class="c" style="width:40px">${index + 1}</td><td>${label}</td><td class="n">${value}</td></tr>`,
    )
    .join("");

  const methodRows = report.byMethod
    .map(
      (row) =>
        `<tr><td>${esc(row.method)}</td><td class="c">${num(row.orders)}</td><td class="n">${num(row.revenue)}</td><td class="c">${percent(row.revenue, k.revenue)}</td></tr>`,
    )
    .join("");

  const dailyRows = report.daily
    .map(
      (row) =>
        `<tr><td class="c">${day(row.date)}</td><td class="c">${num(row.orders)}</td><td class="n">${num(row.subtotal)}</td><td class="n">${num(row.discount)}</td><td class="n">${num(row.shippingFee)}</td><td class="n">${num(row.revenue)}</td></tr>`,
    )
    .join("");

  const topRows = report.topProducts
    .map(
      (row, index) =>
        `<tr><td class="c">${index + 1}</td><td>${esc(row.name)}</td><td class="c">${num(row.quantity)}</td><td class="n">${num(row.revenue)}</td></tr>`,
    )
    .join("");

  return `<!doctype html><html lang="vi"><head><meta charset="utf-8"><title>Báo cáo doanh thu ${day(from)} - ${day(to)}</title><style>${STYLE}</style></head><body>
<div class="head">
  <div><h2>${esc(store.name)}</h2>${store.address ? `<p>${esc(store.address)}</p>` : ""}${store.taxCode ? `<p>MST: ${esc(store.taxCode)}</p>` : ""}${store.phone ? `<p>Điện thoại: ${esc(store.phone)}</p>` : ""}</div>
  <div class="right"><p>Mẫu: BC-DT-01</p><p>Ngày lập: ${printed.toLocaleDateString("vi-VN")}</p></div>
</div>
<h1>Báo cáo doanh thu</h1>
<p class="period">Từ ngày ${day(from)} đến ngày ${day(to)}</p>

<h3>I. Tổng hợp chỉ tiêu</h3>
<table><thead><tr><th>STT</th><th>Chỉ tiêu</th><th>Giá trị</th></tr></thead><tbody>${sumRows}</tbody></table>
<p class="note">Doanh thu thực thu = đơn đã thanh toán (chuyển khoản đã nhận hoặc COD đã giao), không tính đơn huỷ / hoàn; đơn tính theo ngày đặt. Lãi gộp = tiền hàng sau giảm giá − giá vốn lúc bán (không gồm phí vận chuyển).${
  k.missingCostItems ? ` <b>Có ${num(k.missingCostItems)} sản phẩm bán ra chưa có giá vốn nên lãi gộp đang cao hơn thực tế.</b>` : ""
} Đơn vị: VND.</p>

<h3>II. Doanh thu theo phương thức thanh toán</h3>
<table><thead><tr><th>Phương thức</th><th>Số đơn</th><th>Doanh thu (đ)</th><th>Tỷ trọng</th></tr></thead><tbody>${methodRows}
<tr class="total"><td>Cộng</td><td class="c">${num(k.paidOrders)}</td><td class="n">${num(k.revenue)}</td><td class="c">100%</td></tr></tbody></table>

<h3>III. Doanh thu theo ngày</h3>
<table><thead><tr><th>Ngày</th><th>Số đơn</th><th>Tạm tính (đ)</th><th>Giảm giá (đ)</th><th>Phí ship (đ)</th><th>Doanh thu (đ)</th></tr></thead><tbody>${dailyRows}
<tr class="total"><td class="c">Tổng cộng</td><td class="c">${num(k.paidOrders)}</td><td class="n">${num(k.subtotal)}</td><td class="n">${num(k.discount)}</td><td class="n">${num(k.shippingFee)}</td><td class="n">${num(k.revenue)}</td></tr></tbody></table>

<h3>IV. Top ${report.topProducts.length} sản phẩm bán chạy</h3>
<table><thead><tr><th>STT</th><th>Sản phẩm</th><th>Số lượng</th><th>Doanh thu (đ)</th></tr></thead><tbody>${topRows}</tbody></table>

<p style="text-align:right;margin-top:20px"><i>Ngày ${printed.getDate()} tháng ${printed.getMonth() + 1} năm ${printed.getFullYear()}</i></p>
<div class="sign"><div><b>Người lập báo cáo</b><em>(Ký, ghi rõ họ tên)</em></div><div><b>Kế toán</b><em>(Ký, ghi rõ họ tên)</em></div><div><b>Chủ cửa hàng</b><em>(Ký, đóng dấu)</em></div></div>
</body></html>`;
}
