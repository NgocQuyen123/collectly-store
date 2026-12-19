"use client";

import { Img } from "@/components/ui/img";
import { money } from "@/lib/format";
import { adminDeleteLinkClassName, adminFieldClassName } from "../../components/form-styles";
import { VariantSearchBox } from "../../components/variant-search-box";
import type { VariantOption } from "../../hooks/useVariantSearch";
import { searchOrderProducts } from "../api";
import { draftSubtotal, type DraftLine } from "../order-form-model";

/** Danh sách sản phẩm của đơn đang soạn: tìm thêm phiên bản, sửa số lượng, xoá dòng. */
export function OrderLinesEditor({
  lines,
  onAdd,
  onChange,
  onRemove,
  priceNote,
}: {
  lines: DraftLine[];
  onAdd: (variant: VariantOption) => void;
  onChange: (sku: string, quantity: string) => void;
  onRemove: (sku: string) => void;
  /** Ghi chú dưới tạm tính (vd: dòng cũ giữ giá lúc đặt). */
  priceNote?: string;
}) {
  return (
    <div className="space-y-3">
      <VariantSearchBox
        name="order-products"
        search={searchOrderProducts}
        onPick={onAdd}
        selected={new Set(lines.map((line) => line.sku))}
        disabled={(row) => (row.stock <= 0 ? "Hết hàng" : undefined)}
      />
      {lines.length === 0 ? (
        <p className="border border-dashed border-[#c3c4c7] p-4 text-center text-[13px] text-[#646970]">
          Chưa có sản phẩm. Tìm theo tên hoặc SKU để thêm.
        </p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[560px] text-left text-[13px]">
            <thead>
              <tr className="border-b border-[#dcdcde] text-[#646970]">
                <th className="py-2 font-normal">Sản phẩm</th>
                <th className="py-2 text-right font-normal">Đơn giá</th>
                <th className="py-2 text-right font-normal">Số lượng</th>
                <th className="py-2 text-right font-normal">Thành tiền</th>
                <th className="py-2" />
              </tr>
            </thead>
            <tbody>
              {lines.map((line) => {
                const quantity = Number(line.quantity);
                const overStock = line.stock !== undefined && quantity > line.stock;
                return (
                  <tr key={line.sku} className="border-b border-[#f0f0f1]">
                    <td className="py-2">
                      <div className="flex items-center gap-3">
                        {line.image ? (
                          <Img src={line.image} alt="" className="size-10 object-contain" />
                        ) : (
                          <span className="size-10 bg-[#f0f0f1]" />
                        )}
                        <div>
                          <div className="font-medium">{line.name}</div>
                          <div className="text-[12px] text-[#646970]">
                            <span className="font-mono">{line.sku}</span>
                            {line.variantLabel && ` · ${line.variantLabel}`}
                            {line.stock !== undefined && ` · tồn ${line.stock}`}
                            {!line.existing && <span className="ml-1 text-[#2271b1]">(mới)</span>}
                          </div>
                          {overStock && <div className="text-[12px] text-[#d63638]">Vượt tồn kho hiện có</div>}
                        </div>
                      </div>
                    </td>
                    <td className="py-2 text-right">{money.format(line.price)}</td>
                    <td className="py-2 text-right">
                      <input
                        className={`${adminFieldClassName} ml-auto w-20! text-right`}
                        type="number"
                        min={1}
                        max={100}
                        step={1}
                        value={line.quantity}
                        aria-label={`Số lượng ${line.sku}`}
                        onChange={(event) => onChange(line.sku, event.target.value)}
                      />
                    </td>
                    <td className="py-2 text-right font-medium">
                      {Number.isInteger(quantity) && quantity > 0 ? money.format(line.price * quantity) : "—"}
                    </td>
                    <td className="py-2 pl-3 text-right">
                      <button type="button" className={adminDeleteLinkClassName} onClick={() => onRemove(line.sku)}>
                        Xoá
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          <p className="mt-2 text-right text-[13px]">
            Tiền hàng: <strong>{money.format(draftSubtotal(lines))}</strong>
          </p>
          {priceNote && <p className="mt-1 text-right text-[12px] text-[#646970]">{priceNote}</p>}
        </div>
      )}
    </div>
  );
}
