import type { Product } from "@/features/products/types";
import type { useShelfCardEditor } from "../hooks/useShelfCardEditor";
import { countProducts, MAX_SHELF_PRODUCTS, type ShelfItem } from "../store-shelf-model";
import { CardEditor } from "./card-editor";
import { ProductSearchPanel } from "./product-search-panel";
import { ShelfContentList } from "./shelf-content-list";

type Props = {
  items: ShelfItem[];
  cardEditor: ReturnType<typeof useShelfCardEditor>;
  onAddProduct: (product: Product) => void;
  onMove: (index: number, delta: -1 | 1) => void;
  onRemove: (key: string) => void;
};

/** Nội dung section chọn tay: bên trái tìm sản phẩm / soạn thẻ quảng bá, bên phải danh sách theo thứ tự hiển thị. */
export function ShelfManualContent({ items, cardEditor, onAddProduct, onMove, onRemove }: Props) {
  const editing = cardEditor.editing;
  const chosenIds = new Set(items.flatMap((item) => (item.kind === "product" ? [item.product._id] : [])));

  return (
    <div className="grid gap-4 md:grid-cols-2">
      {editing ? (
        <CardEditor
          draft={editing.draft}
          isNew={editing.isNew}
          position={editing.position}
          maxPosition={items.length + (editing.isNew ? 1 : 0)}
          uploading={cardEditor.uploading}
          error={cardEditor.error}
          onPatch={cardEditor.patch}
          onPosition={cardEditor.setPosition}
          onUpload={(file) => void cardEditor.upload(file)}
          onSave={cardEditor.save}
          onCancel={cardEditor.close}
        />
      ) : (
        <ProductSearchPanel
          chosenIds={chosenIds}
          full={countProducts(items) >= MAX_SHELF_PRODUCTS}
          onAdd={onAddProduct}
        />
      )}
      <ShelfContentList
        items={items}
        editingKey={editing?.key}
        onMove={onMove}
        onRemove={(key) => {
          if (key === editing?.key) cardEditor.close();
          onRemove(key);
        }}
        onEditCard={(key) => cardEditor.open(items, key)}
        onAddCard={() => cardEditor.open(items)}
      />
    </div>
  );
}
