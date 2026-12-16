import type { Product } from "@/features/products/types";
import { formatPriceRange } from "../product-form-model";

type ProductRowProps = {
  product: Product;
  categoryName: string;
  onEdit: (product: Product) => void;
  onDelete: (product: Product) => void;
};

function summarize(product: Product) {
  const thumbnail = product.variants.find((variant) => variant.color?.images?.[0]?.url)?.color?.images?.[0]?.url ?? "";
  const prices = product.variants.map((variant) => variant.price).filter((price) => typeof price === "number");
  const priceLabel = formatPriceRange(prices.length ? Math.min(...prices) : 0, prices.length ? Math.max(...prices) : 0);
  const totalStock = product.variants.reduce((sum, variant) => sum + (variant.stock || 0), 0);
  return { thumbnail, priceLabel, totalStock };
}

/** Một dòng sản phẩm trong bảng quản trị. */
export function ProductRow({ product, categoryName, onEdit, onDelete }: ProductRowProps) {
  const { thumbnail, priceLabel, totalStock } = summarize(product);

  return (
    <tr className="group transition-colors hover:bg-[#f6f7f7]">
      <td className="px-3 py-2 text-center align-middle">
        <div className="mx-auto flex size-11 items-center justify-center overflow-hidden rounded-[2px] border border-[#dcdcde] bg-[#f0f0f1]">
          {thumbnail ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={thumbnail} alt={product.name} className="size-full object-cover" />
          ) : (
            <span className="text-xs text-[#8c8f94]">Không ảnh</span>
          )}
        </div>
      </td>

      <td className="min-w-[200px] px-3 py-2.5 align-top">
        <div className="font-semibold text-[#1d2327]">
          <button
            type="button"
            onClick={() => onEdit(product)}
            className="cursor-pointer text-left hover:text-[#2271b1]"
          >
            {product.name}
          </button>
        </div>
        <div className="max-w-xs truncate font-mono text-[11px] text-[#646970]">slug: /{product.slug}</div>
        <div className="mt-1 flex items-center gap-1.5 text-[11px] text-[#2271b1]">
          <button type="button" onClick={() => onEdit(product)} className="cursor-pointer hover:underline">
            Chỉnh sửa
          </button>
          <span className="text-[#dcdcde]">|</span>
          <button
            type="button"
            onClick={() => onDelete(product)}
            className="cursor-pointer text-[#b32d2e] hover:underline"
          >
            Xóa
          </button>
        </div>
      </td>

      <td className="px-3 py-2.5 align-top text-[#2c3338]">
        <span className="rounded bg-[#f0f0f1] px-2 py-0.5 text-xs font-medium">{categoryName}</span>
      </td>

      <td className="px-3 py-2.5 align-top text-[#2c3338]">
        <div>{product.variants.length} phiên bản</div>
        <div className="text-xs text-[#646970]">Tổng kho: {totalStock}</div>
      </td>

      <td className="px-3 py-2.5 align-top font-medium text-[#1d2327]">{priceLabel}</td>

      <td className="px-3 py-2.5 align-top">
        <ProductStatusBadge isActive={Boolean(product.isActive)} />
        {product.isFeatured && (
          <div className="mt-1">
            <span className="inline-flex items-center gap-1 rounded bg-[#fcf9e8] px-2 py-0.5 text-[11px] font-medium text-[#8a6116]">
              ★ Nổi bật
            </span>
          </div>
        )}
      </td>
    </tr>
  );
}

function ProductStatusBadge({ isActive }: { isActive: boolean }) {
  return isActive ? (
    <span className="inline-flex items-center gap-1 rounded bg-[#edf5e0] px-2 py-0.5 text-[11px] font-medium text-[#007017]">
      <span className="size-1.5 rounded-full bg-[#00a32a]" />
      Đang bán
    </span>
  ) : (
    <span className="inline-flex items-center gap-1 rounded bg-[#f0f0f1] px-2 py-0.5 text-[11px] font-medium text-[#50575e]">
      <span className="size-1.5 rounded-full bg-[#8c8f94]" />
      Bản nháp
    </span>
  );
}
