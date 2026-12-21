"use client";

import { money } from "@/lib/format";
import { AdminTable, Td } from "../../components/admin-table";
import { adminDeleteLinkClassName, adminFieldClassName } from "../../components/form-styles";
import { lineTotal, projectedCost, type ReceiptLineDraft } from "../receipt-form-model";

/** Bảng dòng hàng của phiếu nhập đang tạo: sửa số lượng, giá nhập; xem giá vốn mới dự kiến. */
export function ReceiptLinesTable({
  lines,
  totals,
  onChange,
  onRemove,
}: {
  lines: ReceiptLineDraft[];
  totals: { quantity: number; cost: number };
  onChange: (sku: string, patch: Partial<ReceiptLineDraft>) => void;
  onRemove: (sku: string) => void;
}) {
  return (
    <AdminTable
      rowCount={lines.length}
      empty="Chưa có dòng hàng. Tìm sản phẩm ở trên để thêm."
      minWidth={860}
      columns={[
        { label: "Sản phẩm" },
        { label: "Tồn hiện tại", className: "text-right" },
        { label: "Số lượng nhập", className: "text-right" },
        { label: "Giá nhập (VND)", className: "text-right" },
        { label: "Thành tiền", className: "text-right" },
        { label: "Giá vốn mới", className: "text-right" },
        { label: "" },
      ]}
      footer={
        lines.length > 0 && (
          <div className="flex justify-end gap-6 px-3 py-2 text-[13px]">
            <span>
              Tổng số lượng: <strong>{totals.quantity}</strong>
            </span>
            <span>
              Tổng tiền hàng: <strong>{money.format(totals.cost)}</strong>
            </span>
          </div>
        )
      }
    >
      {lines.map((line) => {
        const projected = projectedCost(line);
        return (
          <tr key={line.sku}>
            <Td>
              <div className="font-medium">{line.name}</div>
              <div className="text-[12px] text-[#646970]">
                <span className="font-mono">{line.sku}</span>
                {line.variantLabel && ` · ${line.variantLabel}`}
              </div>
            </Td>
            <Td className="text-right">{line.stock}</Td>
            <Td className="text-right">
              <input
                className={`${adminFieldClassName} ml-auto w-24! text-right`}
                type="number"
                min={1}
                step={1}
                value={line.quantity}
                aria-label={`Số lượng nhập ${line.sku}`}
                onChange={(event) => onChange(line.sku, { quantity: event.target.value })}
              />
            </Td>
            <Td className="text-right">
              <input
                className={`${adminFieldClassName} ml-auto w-32! text-right`}
                type="number"
                min={0}
                step={1000}
                value={line.unitCost}
                placeholder="0"
                aria-label={`Giá nhập ${line.sku}`}
                onChange={(event) => onChange(line.sku, { unitCost: event.target.value })}
              />
            </Td>
            <Td className="text-right">{money.format(lineTotal(line))}</Td>
            <Td className="text-right text-[12px]">
              {projected === undefined ? "—" : money.format(projected)}
              {line.costPrice !== undefined && (
                <div className="text-[#646970]">hiện {money.format(line.costPrice)}</div>
              )}
            </Td>
            <Td className="text-right">
              <button type="button" className={adminDeleteLinkClassName} onClick={() => onRemove(line.sku)}>
                Xoá
              </button>
            </Td>
          </tr>
        );
      })}
    </AdminTable>
  );
}
