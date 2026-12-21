"use client";

import { useStoreShelves } from "../hooks/useStoreShelves";
import { mergeShelves } from "../shelf-cards";
import { STORE_SHELVES } from "../store-showcase";
import { StoreShelf } from "./store-shelf";

/**
 * Các kệ của trang Cửa Hàng: kệ admin chọn ở /admin/store-shelves thay lần lượt các kệ mẫu, vẽ bằng thẻ lớn
 * như kệ "Sản phẩm mới nhất." (xem `mergeShelves`). Không tải được thì hiện kệ mẫu như cũ.
 */
export function StoreShelves() {
  const { shelves, error, loading } = useStoreShelves();
  if (loading) return null;
  const list = error ? STORE_SHELVES : mergeShelves(STORE_SHELVES, shelves);
  return list.map((shelf) => <StoreShelf key={shelf.id} shelf={shelf} />);
}
