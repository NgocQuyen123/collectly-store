"use client";

import { HomeGallery } from "./components/home-gallery";
import { HomeRibbon } from "./components/home-ribbon";
import { HomeTile } from "./components/home-tile";
import { SHOWCASE_GALLERY } from "./gallery-showcase";
import { useHomeTiles } from "./hooks/useHomeTiles";

/** Trang chủ: dải thông báo → ô giới thiệu tràn ngang → lưới 2 cột → băng chuyền nội dung nổi bật. */
export function HomePage() {
  const { loading, hero, grid } = useHomeTiles();
  return (
    <main className="home">
      <HomeRibbon />
      {loading && hero.length === 0 && <div className="home-tile home-tile-hero home-tile-skeleton" aria-busy="true" />}
      <div className="home-stack">
        {hero.map((tile, position) => (
          <HomeTile key={tile.id} tile={tile} priority={position === 0} />
        ))}
      </div>
      {grid.length > 0 && (
        <div className="home-grid">
          {grid.map((tile) => (
            <HomeTile key={tile.id} tile={tile} size="grid" />
          ))}
        </div>
      )}
      <HomeGallery slides={SHOWCASE_GALLERY} />
    </main>
  );
}
