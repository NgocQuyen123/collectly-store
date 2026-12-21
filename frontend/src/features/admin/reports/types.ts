export type DashboardRange = "day" | "week" | "month" | "year";

export type Kpi = { value: number; change: number | null };

/** Lãi gộp = tiền hàng (sau giảm giá) − giá vốn; `missingCostItems` = số sản phẩm đã bán chưa có giá vốn (tính vốn 0). */
export type ProfitKpi = Kpi & { margin: number; missingCostItems: number };

export type FreeShippingStats = {
  orders: number;
  discount: number;
  byRule: { ruleId: string; ruleName: string; orders: number; discount: number; revenue: number }[];
};

export type Dashboard = {
  range: { key: DashboardRange; from: string; to: string; unit: string };
  kpis: {
    revenue: Kpi;
    orders: Kpi;
    averageOrderValue: Kpi;
    newCustomers: Kpi;
    cancelled: Kpi;
    grossProfit: ProfitKpi;
  };
  byStatus: Record<string, number>;
  series: { label: string; revenue: number; orders: number }[];
  topProducts: { _id: string; name: string; image?: string; quantity: number; revenue: number }[];
  lowStock: { threshold: number; items: { productId: string; name: string; sku: string; stock: number }[] };
  freeShipping: FreeShippingStats;
};

export type ExportType = "revenue" | "orders" | "inventory" | "shipping" | "transactions";

export const EXPORT_TYPES: { value: ExportType; label: string }[] = [
  { value: "revenue", label: "Doanh thu theo ngày" },
  { value: "orders", label: "Danh sách đơn hàng" },
  { value: "inventory", label: "Tồn kho" },
  { value: "shipping", label: "Vận chuyển & phí ship" },
  { value: "transactions", label: "Giao dịch thanh toán" },
];
