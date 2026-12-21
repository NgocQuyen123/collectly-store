"use client";

import { useState } from "react";
import type { Category } from "@/features/categories/types";
import { money } from "@/lib/format";
import { AdminField } from "../../components/admin-field";
import { AdminModal } from "../../components/admin-modal";
import {
  adminDangerButtonClassName,
  adminFieldClassName,
  adminPrimaryButtonClassName,
  adminSecondaryButtonClassName,
} from "../../components/form-styles";
import { groupCategories } from "../category-groups";
import { adjustPriceByPercent, parseBulkPercent } from "../product-form-model";
import type { BulkProductAction } from "../types";

type ProductBulkBarProps = {
  count: number;
  busy: boolean;
  categories: Category[];
  onAction: (action: BulkProductAction, extra?: { categoryId?: string; percent?: number }) => Promise<boolean>;
  onDelete: () => void;
  onClear: () => void;
};

const SAMPLE_PRICE = 10_000_000;

/** Thanh thao tác khi đã chọn sản phẩm: mở bán / ẩn, nổi bật, đổi danh mục, đổi giá %, xoá. */
export function ProductBulkBar({ count, busy, categories, onAction, onDelete, onClear }: ProductBulkBarProps) {
  const [dialog, setDialog] = useState<"category" | "price" | null>(null);
  const [categoryId, setCategoryId] = useState("");
  const [percentText, setPercentText] = useState("");
  const { parents, childrenByParent } = groupCategories(categories);
  const percent = parseBulkPercent(percentText);
  const ready = dialog === "category" ? Boolean(categoryId) : percent !== null;

  async function apply() {
    const ok =
      dialog === "category"
        ? await onAction("category", { categoryId })
        : await onAction("price", { percent: percent ?? 0 });
    if (!ok) return;
    setDialog(null);
    setCategoryId("");
    setPercentText("");
  }

  const button = (label: string, action: BulkProductAction) => (
    <button
      type="button"
      className={adminSecondaryButtonClassName}
      disabled={busy}
      onClick={() => void onAction(action)}
    >
      {label}
    </button>
  );

  return (
    <div className="mb-3 flex flex-wrap items-center gap-2 border border-[#c3c4c7] bg-white px-3 py-2 text-[13px]">
      <span>
        Đã chọn <strong>{count}</strong> sản phẩm:
      </span>
      {button("Mở bán", "show")}
      {button("Ẩn", "hide")}
      {button("Gắn nổi bật", "feature")}
      {button("Bỏ nổi bật", "unfeature")}
      <button
        type="button"
        className={adminSecondaryButtonClassName}
        disabled={busy}
        onClick={() => setDialog("category")}
      >
        Đổi danh mục
      </button>
      <button
        type="button"
        className={adminSecondaryButtonClassName}
        disabled={busy}
        onClick={() => setDialog("price")}
      >
        Đổi giá %
      </button>
      <button type="button" className={adminDangerButtonClassName} disabled={busy} onClick={onDelete}>
        Xoá
      </button>
      <button type="button" className="cursor-pointer text-[#2271b1] hover:underline" onClick={onClear}>
        Bỏ chọn
      </button>

      {dialog && (
        <AdminModal
          title={dialog === "category" ? `Chuyển ${count} sản phẩm sang danh mục khác` : `Đổi giá ${count} sản phẩm`}
          onClose={() => setDialog(null)}
          footer={
            <>
              <button type="button" className={adminSecondaryButtonClassName} onClick={() => setDialog(null)}>
                Huỷ
              </button>
              <button
                type="button"
                className={adminPrimaryButtonClassName}
                disabled={busy || !ready}
                onClick={() => void apply()}
              >
                {busy ? "Đang áp dụng…" : "Áp dụng"}
              </button>
            </>
          }
        >
          {dialog === "category" ? (
            <AdminField label="Danh mục mới" hint="Chọn danh mục gốc hoặc danh mục con.">
              <select
                className={adminFieldClassName}
                value={categoryId}
                onChange={(event) => setCategoryId(event.target.value)}
              >
                <option value="">Chọn danh mục</option>
                {parents.map((parent) => {
                  const children = childrenByParent.get(parent._id) ?? [];
                  return (
                    <optgroup key={parent._id} label={parent.name}>
                      <option value={parent._id}>{parent.name} (danh mục gốc)</option>
                      {children.map((child) => (
                        <option key={child._id} value={child._id}>
                          {child.name}
                        </option>
                      ))}
                    </optgroup>
                  );
                })}
              </select>
            </AdminField>
          ) : (
            <AdminField
              label="Phần trăm thay đổi"
              hint="Số âm = giảm giá, số dương = tăng giá (từ -90 đến 500). Áp cho mọi phiên bản, làm tròn tới 1.000đ; giá gạch ngang không còn cao hơn giá mới sẽ bị bỏ."
              error={percentText.trim() && percent === null ? "Nhập số nguyên khác 0, từ -90 đến 500." : undefined}
            >
              <input
                type="number"
                className={adminFieldClassName}
                placeholder="Ví dụ: -10"
                step={1}
                min={-90}
                max={500}
                value={percentText}
                onChange={(event) => setPercentText(event.target.value)}
              />
            </AdminField>
          )}
          {dialog === "price" && percent !== null && (
            <p className="text-[12px] text-[#50575e]">
              Ví dụ: {money.format(SAMPLE_PRICE)} →{" "}
              <strong>{money.format(adjustPriceByPercent(SAMPLE_PRICE, percent))}</strong>
            </p>
          )}
        </AdminModal>
      )}
    </div>
  );
}
