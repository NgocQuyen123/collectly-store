import { api } from "@/lib/api";
import type { Banner, BannerPosition } from "./types";

export const getBanners = (position?: BannerPosition) =>
  api<Banner[]>(`/banners${position ? `?position=${position}` : ""}`);
