import type { Banner, HomeTile } from "./types";

/** Banner → ô trang chủ: nút phụ "Tìm hiểu thêm", nút chính theo chữ admin nhập (mặc định "Mua"). */
export function bannerToTile(banner: Banner): HomeTile {
  return {
    id: banner._id,
    title: banner.title,
    subtitle: banner.subtitle,
    image: banner.image,
    mobileImage: banner.mobileImage,
    theme: banner.theme,
    fit: "cover",
    learnHref: banner.link || "/cua-hang",
    buyHref: banner.link || undefined,
    buyLabel: banner.ctaLabel || "Mua",
  };
}
