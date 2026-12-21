"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { Img } from "@/components/ui/img";
import { money } from "@/lib/format";
import { AdminAlert } from "../components/admin-alert";
import { AdminBadge } from "../components/admin-badge";
import { AdminPageHeader } from "../components/admin-page-header";
import { AdminTable, Td } from "../components/admin-table";
import { AdminToolbar } from "../components/admin-toolbar";
import { adminPrimaryButtonClassName, adminRowActionClassName } from "../components/form-styles";
import { Pagination } from "../components/pagination";
import { StatusTabs } from "../components/status-tabs";
import { useAdminList } from "../hooks/useAdminList";
import { getStock } from "./api";
import { AdjustStockModal } from "./components/adjust-stock-modal";
import { CostModal } from "./components/cost-modal";
import { InventoryLogs } from "./components/inventory-logs";
import { marginPercent, type StockRow } from "./types";

type Editing = { kind: "stock" | "cost"; row: StockRow } | null;

/** Quản lý tồn kho (UC26): danh sách biến thể, giá vốn, cảnh báo sắp hết, nhập / điều chỉnh, lịch sử. */
export function AdminInventory() {
  const initialSearch = useSearchParams().get("search") ?? "";
  const [tab, setTab] = useState("stock");
  const stock = useAdminList("inventory", { search: initialSearch, lowOnly: "" }, getStock);
  const [editing, setEditing] = useState<Editing>(null);
  const [notice, setNotice] = useState("");
  const [logsVersion, setLogsVersion] = useState(0);
  const page = stock.data;
  const threshold = page?.threshold ?? 5;
  const done = (message: string) => {
    setEditing(null);
    setNotice(message);
    setLogsVersion((value) => value + 1);
    stock.reload();
  };

  return (
    <div className="w-full">
      <AdminPageHeader
        title="Tồn kho"
        description={`Biến thể có tồn ≤ ${threshold} được đánh dấu sắp hết hàng. Nhập hàng từ nhà cung cấp nên tạo phiếu nhập để có giá vốn.`}
        actions={
          <Link href="/admin/stock-receipts/new" className={adminPrimaryButtonClassName}>
            Tạo phiếu nhập
          </Link>
        }
      />
      {stock.error && <AdminAlert>{stock.error}</AdminAlert>}
      {notice && (
        <AdminAlert tone="success" onDismiss={() => setNotice("")}>
          {notice}
        </AdminAlert>
      )}
      <StatusTabs
        tabs={[
          { value: "stock", label: "Tồn kho" },
          { value: "low", label: "Sắp hết hàng" },
          { value: "logs", label: "Lịch sử thay đổi" },
        ]}
        value={tab}
        onChange={(value) => {
          setTab(value);
          if (value !== "logs") stock.setFilter({ lowOnly: value === "low" ? "true" : "" });
        }}
      />
      {tab === "logs" ? (
        <InventoryLogs reloadKey={logsVersion} />
      ) : (
        <>
          <AdminToolbar
            search={stock.filters.search}
            onSearch={(search) => stock.setFilter({ search })}
            placeholder="Tên sản phẩm hoặc SKU"
          />
          <AdminTable
            loading={stock.loading}
            rowCount={page?.data.length ?? 0}
            empty="Không có biến thể phù hợp."
            columns={[
              { label: "Sản phẩm" },
              { label: "SKU" },
              { label: "Phiên bản" },
              { label: "Giá bán", className: "text-right" },
              { label: "Giá vốn", className: "text-right" },
              { label: "Tồn kho", className: "text-right" },
              { label: "" },
            ]}
            footer={
              <Pagination
                page={stock.page}
                pageSize={page?.limit ?? 30}
                total={page?.total ?? 0}
                unit="biến thể"
                onPageChange={stock.setPage}
              />
            }
          >
            {page?.data.map((row) => {
              const margin = marginPercent(row.price, row.costPrice);
              return (
                <tr key={row.sku}>
                  <Td>
                    <div className="flex items-center gap-2">
                      {row.image ? (
                        <Img src={row.image} alt="" className="size-9 object-contain" />
                      ) : (
                        <span className="size-9 bg-[#f0f0f1]" />
                      )}
                      <span>
                        {row.name}
                        {!row.isActive && <span className="ml-1 text-[12px] text-[#646970]">(đang ẩn)</span>}
                      </span>
                    </div>
                  </Td>
                  <Td className="font-mono text-[12px]">{row.sku}</Td>
                  <Td>{[row.color, ...Object.values(row.options ?? {})].filter(Boolean).join(" · ")}</Td>
                  <Td className="text-right">{money.format(row.price)}</Td>
                  <Td className="text-right">
                    {row.costPrice === undefined ? (
                      <span className="text-[12px] text-[#996800]">Chưa có</span>
                    ) : (
                      <>
                        {money.format(row.costPrice)}
                        {margin !== undefined && (
                          <div className={`text-[12px] ${margin < 0 ? "text-[#d63638]" : "text-[#646970]"}`}>
                            lãi {margin}%
                          </div>
                        )}
                      </>
                    )}
                  </Td>
                  <Td className="text-right">
                    {row.stock === 0 ? (
                      <AdminBadge tone="red">Hết hàng</AdminBadge>
                    ) : row.stock <= threshold ? (
                      <AdminBadge tone="yellow">{row.stock} — sắp hết</AdminBadge>
                    ) : (
                      <strong>{row.stock}</strong>
                    )}
                  </Td>
                  <Td className="whitespace-nowrap text-right">
                    <button
                      type="button"
                      className={adminRowActionClassName}
                      onClick={() => setEditing({ kind: "stock", row })}
                    >
                      Điều chỉnh
                    </button>
                    <span className="mx-1 text-[#c3c4c7]">|</span>
                    <button
                      type="button"
                      className={adminRowActionClassName}
                      onClick={() => setEditing({ kind: "cost", row })}
                    >
                      Giá vốn
                    </button>
                  </Td>
                </tr>
              );
            })}
          </AdminTable>
        </>
      )}
      {editing?.kind === "stock" && (
        <AdjustStockModal row={editing.row} onClose={() => setEditing(null)} onDone={done} />
      )}
      {editing?.kind === "cost" && <CostModal row={editing.row} onClose={() => setEditing(null)} onDone={done} />}
    </div>
  );
}
