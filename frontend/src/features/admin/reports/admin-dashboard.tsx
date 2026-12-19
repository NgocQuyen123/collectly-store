"use client";

import Link from "next/link";
import { useState } from "react";
import { Img } from "@/components/ui/img";
import { money } from "@/lib/format";
import { useApiQuery } from "@/lib/use-api-query";
import { AdminAlert } from "../components/admin-alert";
import { AdminPageHeader } from "../components/admin-page-header";
import { MetaBox } from "../components/meta-box";
import { StatusTabs } from "../components/status-tabs";
import { ORDER_STATUS_TEXT } from "../orders/order-labels";
import { useAdminAccess } from "../shell/hooks/useAdminAccess";
import { getDashboard } from "./api";
import { KpiTile } from "./components/kpi-tile";
import { RevenueChart } from "./components/revenue-chart";
import type { DashboardRange } from "./types";

const RANGES: { value: DashboardRange; label: string }[] = [
  { value: "day", label: "Hôm nay" },
  { value: "week", label: "7 ngày" },
  { value: "month", label: "Tháng này" },
  { value: "year", label: "Năm nay" },
];

/** Tổng quan (UC36): KPI, biểu đồ doanh thu, sản phẩm bán chạy, sắp hết hàng, trạng thái đơn, freeship. */
export function AdminDashboard() {
  const { can, user } = useAdminAccess();
  const [range, setRange] = useState<DashboardRange>("month");
  const allowed = can("reports");
  const { data, error, loading } = useApiQuery(allowed ? `dashboard:${range}` : null, () => getDashboard(range));

  if (!allowed)
    return (
      <div className="w-full">
        <AdminPageHeader
          title={`Xin chào, ${user?.name ?? ""}`}
          description="Chọn chức năng ở menu bên trái để bắt đầu làm việc."
        />
      </div>
    );

  return (
    <div className="w-full">
      <AdminPageHeader
        title="Tổng quan"
        description="Số liệu kinh doanh theo khoảng thời gian, so với kỳ liền trước."
      />
      <StatusTabs tabs={RANGES} value={range} onChange={(value) => setRange(value as DashboardRange)} />
      {error && <AdminAlert>{error}</AdminAlert>}
      {!data && loading && <p className="text-[13px] text-[#646970]">Đang tải số liệu…</p>}
      {data && (
        <div className="space-y-5" style={{ opacity: loading ? 0.6 : 1 }}>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-6">
            <KpiTile
              label="Doanh thu"
              value={money.format(data.kpis.revenue.value)}
              change={data.kpis.revenue.change}
            />
            <KpiTile
              label="Lãi gộp"
              value={money.format(data.kpis.grossProfit.value)}
              change={data.kpis.grossProfit.change}
              note={
                data.kpis.grossProfit.missingCostItems > 0
                  ? `Biên ${data.kpis.grossProfit.margin}% · ${data.kpis.grossProfit.missingCostItems} sản phẩm chưa có giá vốn`
                  : `Biên lãi ${data.kpis.grossProfit.margin}%`
              }
            />
            <KpiTile label="Số đơn" value={String(data.kpis.orders.value)} change={data.kpis.orders.change} />
            <KpiTile
              label="Giá trị TB / đơn"
              value={money.format(data.kpis.averageOrderValue.value)}
              change={data.kpis.averageOrderValue.change}
            />
            <KpiTile
              label="Khách hàng mới"
              value={String(data.kpis.newCustomers.value)}
              change={data.kpis.newCustomers.change}
            />
            <KpiTile
              label="Đơn huỷ / hoàn"
              value={String(data.kpis.cancelled.value)}
              change={data.kpis.cancelled.change}
              invert
            />
          </div>

          <MetaBox title="Doanh thu (đơn đã thanh toán / đã giao)">
            <RevenueChart series={data.series} />
          </MetaBox>

          <div className="grid gap-5 lg:grid-cols-3">
            <MetaBox title="Sản phẩm bán chạy" bodyClassName="p-0">
              {data.topProducts.length === 0 && <p className="p-4 text-[13px] text-[#646970]">Chưa có dữ liệu.</p>}
              {data.topProducts.map((product, index) => (
                <div
                  key={String(product._id)}
                  className="flex items-center gap-3 border-b border-[#f0f0f1] px-4 py-2 text-[13px]"
                >
                  <span className="w-4 text-[#646970]">{index + 1}</span>
                  {product.image ? (
                    <Img src={product.image} alt="" className="size-9 object-contain" />
                  ) : (
                    <span className="size-9 bg-[#f0f0f1]" />
                  )}
                  <span className="flex-1">{product.name}</span>
                  <span className="text-right">
                    <strong>{product.quantity}</strong> <span className="text-[#646970]">đã bán</span>
                    <div className="text-[12px] text-[#646970]">{money.format(product.revenue)}</div>
                  </span>
                </div>
              ))}
            </MetaBox>
            <MetaBox title={`Sắp hết hàng (≤ ${data.lowStock.threshold})`} bodyClassName="p-0">
              {data.lowStock.items.length === 0 && <p className="p-4 text-[13px] text-[#646970]">Tồn kho đều ổn.</p>}
              {data.lowStock.items.map((item) => (
                <Link
                  key={item.sku}
                  href={`/admin/inventory?search=${encodeURIComponent(item.sku)}`}
                  className="flex items-center justify-between border-b border-[#f0f0f1] px-4 py-2 text-[13px] hover:bg-[#f6f7f7]"
                >
                  <span>
                    {item.name}
                    <span className="block text-[12px] text-[#646970]">{item.sku}</span>
                  </span>
                  <span className={item.stock === 0 ? "font-semibold text-[#d63638]" : "font-semibold text-[#996800]"}>
                    {item.stock === 0 ? "Hết hàng" : `Còn ${item.stock}`}
                  </span>
                </Link>
              ))}
            </MetaBox>
            <div className="space-y-5">
              <MetaBox title="Đơn theo trạng thái">
                {Object.entries(data.byStatus).map(([status, count]) => (
                  <Link
                    key={status}
                    href="/admin/orders"
                    className="flex justify-between py-1 text-[13px] hover:text-[#2271b1]"
                  >
                    <span>{ORDER_STATUS_TEXT[status as keyof typeof ORDER_STATUS_TEXT] ?? status}</span>
                    <strong>{count}</strong>
                  </Link>
                ))}
              </MetaBox>
              <MetaBox title="Miễn phí vận chuyển">
                <p className="text-[13px]">
                  <strong>{data.freeShipping.orders}</strong> đơn được giảm phí ship, tổng{" "}
                  <strong>{money.format(data.freeShipping.discount)}</strong>.
                </p>
                <Link className="mt-2 inline-block text-[13px] text-[#2271b1] hover:underline" href="/admin/reports">
                  Xem báo cáo chi tiết ›
                </Link>
              </MetaBox>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
