"use client";

import { adminSecondaryButtonClassName } from "../../components/form-styles";
import { countCards, countProducts, MAX_SHELF_CARDS, MAX_SHELF_PRODUCTS, type ShelfItem } from "../store-shelf-model";
import { ShelfRow } from "./shelf-row";

type Props = {
  items: ShelfItem[];
  editingKey?: string;
  onMove: (index: number, delta: -1 | 1) => void;
  onRemove: (key: string) => void;
  onEditCard: (key: string) => void;
  onAddCard: () => void;
};

const iconButton =
  "grid h-7 w-7 place-items-center border border-[#c3c4c7] bg-white text-[#2271b1] hover:bg-[#f6f7f7] disabled:cursor-not-allowed disabled:text-[#a7aaad]";

/** Nội dung kệ theo đúng thứ tự hiển thị: sản phẩm và thẻ quảng bá, đổi chỗ bằng ↑ ↓. */
export function ShelfContentList({ items, editingKey, onMove, onRemove, onEditCard, onAddCard }: Props) {
  const cards = countCards(items);

  return (
    <section className="min-w-0">
      <div className="mb-2 flex items-center justify-between gap-2">
        <h3 className="font-semibold text-[#1d2327]">
          Nội dung kệ ({countProducts(items)}/{MAX_SHELF_PRODUCTS} sản phẩm · {cards}/{MAX_SHELF_CARDS} thẻ)
        </h3>
        <button
          type="button"
          className={`${adminSecondaryButtonClassName} shrink-0 disabled:cursor-not-allowed disabled:opacity-60`}
          disabled={cards >= MAX_SHELF_CARDS}
          onClick={onAddCard}
        >
          + Thẻ quảng bá
        </button>
      </div>
      <ol className="max-h-[23rem] overflow-y-auto border border-[#dcdcde]">
        {!items.length && <li className="p-3 text-[#646970]">Chưa có sản phẩm hay thẻ nào.</li>}
        {items.map((item, index) => {
          const label = item.kind === "product" ? item.product.name : item.card.title;
          return (
            <ShelfRow
              key={item.key}
              position={index + 1}
              highlighted={item.key === editingKey}
              {...(item.kind === "product"
                ? {
                    image: item.product.image,
                    missingImage: "Chưa có ảnh bìa",
                    title: item.product.name,
                    detail: item.product.price,
                    warning: item.product.isActive ? undefined : "Đang ẩn",
                  }
                : {
                    image: item.card.image,
                    missingImage: "Chưa có ảnh",
                    badge: "Thẻ",
                    title: item.card.title,
                    detail: item.card.eyebrow || "Thẻ quảng bá",
                  })}
            >
              <div className="flex gap-1">
                {item.kind === "card" && (
                  <button
                    type="button"
                    className={`${iconButton} w-auto px-2 text-[12px]`}
                    onClick={() => onEditCard(item.key)}
                  >
                    Sửa
                  </button>
                )}
                <button
                  type="button"
                  className={iconButton}
                  aria-label={`Đưa ${label} lên`}
                  disabled={index === 0}
                  onClick={() => onMove(index, -1)}
                >
                  ↑
                </button>
                <button
                  type="button"
                  className={iconButton}
                  aria-label={`Đưa ${label} xuống`}
                  disabled={index === items.length - 1}
                  onClick={() => onMove(index, 1)}
                >
                  ↓
                </button>
                <button
                  type="button"
                  className={`${iconButton} text-[#b32d2e]`}
                  aria-label={`Bỏ ${label} khỏi kệ`}
                  onClick={() => onRemove(item.key)}
                >
                  ✕
                </button>
              </div>
            </ShelfRow>
          );
        })}
      </ol>
    </section>
  );
}
