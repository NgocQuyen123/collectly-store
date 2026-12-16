"use client";

import { useParams } from "next/navigation";
import { EmptyState } from "@/components/empty-state";
import { ErrorMessage } from "@/components/feedback";
import { StoreHeader } from "./components/store-header";
import { StoreSectionNav } from "./components/store-section-nav";
import { StoreShelf } from "./components/store-shelf";
import { useCategoryStore } from "./hooks/useCategoryStore";

/**
 * Trang danh mục `/cua-hang/<slug>` (vd `/cua-hang/mac`): cùng bố cục trang Cửa Hàng — đầu trang mùa lễ với tên
 * danh mục, menu mục (bấm thì cuộn tới từng section, như trang "Mua iPhone") và 3 section: tất cả các phiên bản,
 * sản phẩm mới nhất, sản phẩm nổi bật (sản phẩm được tích "nổi bật" trong form sản phẩm).
 */
export function CategoryStorePage() {
  const { slug } = useParams<{ slug: string }>();
  const store = useCategoryStore(decodeURIComponent(slug));
  const name = store.category?.name ?? "";

  if (store.notFound) {
    return (
      <main className="store">
        <StoreHeader title="Cửa Hàng" />
        <div className="store-category-empty">
          <EmptyState
            icon="◌"
            title="Không tìm thấy danh mục"
            description="Danh mục có thể đã đổi tên hoặc không còn bán."
            action={{ label: "Về Cửa Hàng", href: "/cua-hang" }}
          />
        </div>
      </main>
    );
  }

  return (
    <main className="store">
      <StoreHeader title={name || " "} subheader={name ? `Cách tốt nhất để mua ${name} bạn yêu thích.` : ""} />
      {store.error && (
        <div className="store-category-empty">
          <ErrorMessage>{store.error}</ErrorMessage>
        </div>
      )}
      {!store.loading && !store.error && !store.hasProducts && (
        <div className="store-category-empty">
          <EmptyState
            icon="◌"
            title={`${name} đang được cập nhật`}
            description="Danh mục này chưa có sản phẩm đang bán. Quay lại sau nhé."
            action={{ label: "Về Cửa Hàng", href: "/cua-hang" }}
          />
        </div>
      )}
      {!store.loading && (
        <>
          <StoreSectionNav
            sections={store.shelves.flatMap((shelf) =>
              shelf.anchor ? [{ anchor: shelf.anchor, label: shelf.navLabel ?? shelf.title }] : [],
            )}
          />
          {store.shelves.map((shelf) => (
            <StoreShelf key={shelf.id} shelf={shelf} />
          ))}
        </>
      )}
    </main>
  );
}
