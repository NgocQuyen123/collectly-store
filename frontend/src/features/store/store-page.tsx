import { ProductNav } from "./components/product-nav";
import { StoreHeader } from "./components/store-header";
import { StoreShelves } from "./components/store-shelves";

/** Trang Cửa Hàng: đầu trang mùa lễ → hàng danh mục (từ database) → các kệ thẻ cuộn ngang (kệ admin chọn thay lần lượt các kệ mẫu). */
export function StorePage() {
  return (
    <main className="store">
      <StoreHeader />
      <ProductNav />
      <StoreShelves />
    </main>
  );
}
