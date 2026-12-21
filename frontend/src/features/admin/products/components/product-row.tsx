import Link from "next/link";
import { AdminBadge } from "../../components/admin-badge";
import { Td } from "../../components/admin-table";
import { adminDeleteLinkClassName, adminRowActionClassName } from "../../components/form-styles";
import { formatPriceRange } from "../product-form-model";
import type { AdminProductRow } from "../types";

type ProductRowProps = {
  product: AdminProductRow;
  checked: boolean;
  busy: boolean;
  onToggle: () => void;
  onEdit: () => void;
  onDuplicate: () => void;
  onDelete: () => void;
};

const Separator = () => <span className="text-[#dcdcde]">|</span>;

/** Một dòng sản phẩm: ảnh, tên + thao tác nhanh, danh mục, giá, tồn kho, đã bán, trạng thái. */
export function ProductRow({ product, checked, busy, onToggle, onEdit, onDuplicate, onDelete }: ProductRowProps) {
  return (
    <tr className="hover:bg-[#f0f6fc]">
      <Td>
        <input type="checkbox" aria-label={`Chọn ${product.name}`} checked={checked} onChange={onToggle} />
      </Td>
      <Td>
        <div className="flex size-11 items-center justify-center overflow-hidden rounded-[2px] border border-[#dcdcde] bg-[#f0f0f1]">
          {product.image ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={product.image} alt="" className="size-full object-cover" />
          ) : (
            <span className="text-[10px] text-[#8c8f94]">Không ảnh</span>
          )}
        </div>
      </Td>
      <Td className="min-w-[220px]">
        <button
          type="button"
          onClick={onEdit}
          className="cursor-pointer text-left font-semibold text-[#2271b1] hover:text-[#135e96]"
        >
          {product.name}
        </button>
        <div className="max-w-xs truncate font-mono text-[11px] text-[#646970]">/{product.slug}</div>
        <div className="mt-1 flex flex-wrap items-center gap-1.5">
          <button type="button" className={adminRowActionClassName} onClick={onEdit}>
            Sửa
          </button>
          <Separator />
          <button type="button" className={adminRowActionClassName} disabled={busy} onClick={onDuplicate}>
            Nhân bản
          </button>
          {product.isActive && (
            <>
              <Separator />
              <Link className={adminRowActionClassName} href={`/san-pham/${product._id}`} target="_blank">
                Xem
              </Link>
            </>
          )}
          <Separator />
          <button type="button" className={adminDeleteLinkClassName} disabled={busy} onClick={onDelete}>
            Xoá
          </button>
        </div>
      </Td>
      <Td>
        <div>{product.category ?? "Chưa phân loại"}</div>
        {product.brand && <div className="text-[12px] text-[#646970]">{product.brand}</div>}
      </Td>
      <Td className="whitespace-nowrap font-medium">{formatPriceRange(product.minPrice, product.maxPrice)}</Td>
      <Td>
        <div className={product.outOfStock ? "font-semibold text-[#d63638]" : "font-medium"}>
          {product.totalStock.toLocaleString("vi-VN")}
        </div>
        <div className="text-[12px] text-[#646970]">{product.variantCount} phiên bản</div>
        {product.outOfStock ? (
          <AdminBadge tone="red">Hết hàng</AdminBadge>
        ) : (
          product.lowStockVariants > 0 && (
            <AdminBadge tone="yellow">{product.lowStockVariants} phiên bản sắp hết</AdminBadge>
          )
        )}
      </Td>
      <Td className="text-right">{(product.soldCount ?? 0).toLocaleString("vi-VN")}</Td>
      <Td>
        <AdminBadge tone={product.isActive ? "green" : "gray"}>{product.isActive ? "Đang bán" : "Đang ẩn"}</AdminBadge>
        {product.isFeatured && (
          <div className="mt-1">
            <AdminBadge tone="yellow">★ Nổi bật</AdminBadge>
          </div>
        )}
      </Td>
    </tr>
  );
}
