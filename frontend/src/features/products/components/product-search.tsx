"use client";

import Link from "next/link";
import { Img } from "@/components/ui/img";
import { SearchIcon } from "@/components/ui/icons";
import { money } from "@/lib/format";
import { useProductSearch } from "../hooks/useProductSearch";

const QUICK_LINKS = ["iPhone", "Tai nghe", "Laptop", "Đồng hồ", "Ốp lưng"];

/** Nút kính lúp trên thanh điều hướng, mở bảng tìm kiếm phủ toàn trang. */
export function ProductSearch() {
  const search = useProductSearch();
  return (
    <>
      <button type="button" className="nav-icon" aria-label="Tìm kiếm" onClick={search.openSearch}>
        <SearchIcon />
      </button>
      {search.open && (
        <div className="search-overlay" onClick={search.close}>
          <div className="search-panel" onClick={(event) => event.stopPropagation()}>
            <div className="search-panel-inner stack">
              <form
                className="row"
                role="search"
                onSubmit={(event) => {
                  event.preventDefault();
                  search.submit();
                }}
              >
                <SearchIcon width={22} height={22} />
                <input
                  className="search-input"
                  autoFocus
                  placeholder="Tìm kiếm sản phẩm"
                  aria-label="Từ khoá tìm kiếm"
                  value={search.keyword}
                  maxLength={100}
                  onChange={(event) => search.setKeyword(event.target.value)}
                />
              </form>

              {!search.keyword.trim() && (
                <div>
                  <p className="popover-title">Tìm nhanh</p>
                  {QUICK_LINKS.map((label) => (
                    <button
                      key={label}
                      type="button"
                      className="suggestion suggestion-button"
                      onClick={() => search.setKeyword(label)}
                    >
                      → {label}
                    </button>
                  ))}
                </div>
              )}

              {search.keyword.trim() && (
                <div aria-live="polite">
                  <p className="popover-title">{search.searching ? "Đang tìm…" : "Gợi ý"}</p>
                  {!search.searching && search.suggestions.length === 0 && (
                    <p className="muted small">Không có sản phẩm khớp. Thử từ khoá khác hoặc xem Cửa Hàng.</p>
                  )}
                  {search.suggestions.map((item) => {
                    const image = item.variants.find((variant) => variant.color?.images?.[0])?.color?.images?.[0]?.url;
                    const price = Math.min(...item.variants.map((variant) => variant.price));
                    return (
                      <Link key={item._id} className="suggestion" href={`/san-pham/${item._id}`} onClick={search.close}>
                        <Img src={image} alt="" />
                        <span style={{ flex: 1 }}>{item.name}</span>
                        <span className="muted">{Number.isFinite(price) ? money.format(price) : ""}</span>
                      </Link>
                    );
                  })}
                  <Link className="text-link small" href="/cua-hang" onClick={search.close}>
                    Xem tất cả sản phẩm tại Cửa Hàng ›
                  </Link>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
