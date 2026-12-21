"use client";

import { useApiQuery } from "@/lib/use-api-query";
import { getBanners } from "../api";
import { bannerToTile } from "../home-tiles";
import { SHOWCASE_GRID, SHOWCASE_HERO } from "../showcase";

/**
 * Ô trang chủ: banner "hero" xếp chồng + banner "promo" dạng lưới (admin quản lý ở /admin/banners).
 * Vị trí nào chưa có banner thì dùng bộ ô trưng bày mặc định (ảnh trong `src/images`).
 */
export function useHomeTiles() {
  const banners = useApiQuery("home-banners", () => getBanners());
  const heroBanners = (banners.data ?? []).filter((banner) => banner.position === "hero").map(bannerToTile);
  const promoBanners = (banners.data ?? []).filter((banner) => banner.position === "promo").map(bannerToTile);
  const loaded = !banners.loading;
  return {
    loading: banners.loading,
    hero: loaded ? (heroBanners.length ? heroBanners : SHOWCASE_HERO) : [],
    grid: loaded ? (promoBanners.length ? promoBanners : SHOWCASE_GRID) : [],
  };
}
