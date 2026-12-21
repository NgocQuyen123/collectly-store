/**
 * Ô trưng bày mặc định của trang chủ (ảnh nền trong `src/images`), dùng khi admin chưa tạo banner.
 * Ảnh lấy từ trang chủ apple.com/vn — CHỈ dùng khi chạy local để học, không triển khai công khai.
 */
import heroHoliday from "@/images/hero-holiday.jpg";
import heroIpadSmall from "@/images/hero-ipad-small.jpg";
import heroIpadTall from "@/images/hero-ipad-tall.jpg";
import heroIpad from "@/images/hero-ipad.jpg";
import heroIphoneSmall from "@/images/hero-iphone-small.jpg";
import heroIphoneTall from "@/images/hero-iphone-tall.jpg";
import heroIphone from "@/images/hero-iphone.jpg";
import airpodsSmall from "@/images/promo-airpods-pro-3-small.jpg";
import airpods from "@/images/promo-airpods-pro-3.jpg";
import appleTvSmall from "@/images/promo-apple-tv-small.jpg";
import appleTv from "@/images/promo-apple-tv.jpg";
import watchSmall from "@/images/promo-apple-watch-small.jpg";
import watch from "@/images/promo-apple-watch.jpg";
import ipadMiniSmall from "@/images/promo-ipad-mini-small.jpg";
import ipadMini from "@/images/promo-ipad-mini.jpg";
import macbookM6Small from "@/images/promo-macbook-m6-small.jpg";
import macbookM6 from "@/images/promo-macbook-m6.jpg";
import macbookProledSmall from "@/images/promo-macbook-proled-small.jpg";
import macbookProled from "@/images/promo-macbook-proled.jpg";
import type { HomeTile } from "./types";

const STORE_HREF = "/cua-hang";

type TileImages = { image: { src: string }; mobile?: { src: string }; tall?: { src: string } };
type TileOptions = { buyLabel?: string; copyPosition?: HomeTile["copyPosition"]; learn?: boolean };

function tile(
  id: string,
  title: string,
  subtitle: string,
  theme: HomeTile["theme"],
  images: TileImages,
  { buyLabel = "Mua", copyPosition, learn = true }: TileOptions = {},
): HomeTile {
  return {
    id,
    title,
    subtitle,
    theme,
    fit: "anchored",
    copyPosition,
    image: images.image.src,
    mobileImage: images.mobile?.src,
    tallImage: images.tall?.src,
    learnHref: learn ? STORE_HREF : undefined,
    buyHref: STORE_HREF,
    buyLabel,
  };
}

export const SHOWCASE_HERO: HomeTile[] = [
  tile("iphone", "iPhone", "Giới thiệu dòng iPhone mạnh mẽ nhất từng có.", "light", {
    image: heroIphone,
    mobile: heroIphoneSmall,
    tall: heroIphoneTall,
  }),
  tile(
    "holiday",
    "Quà nhận là yêu.",
    "Tìm gì xứng với người ấy dịp lễ này.",
    "dark",
    { image: heroHoliday },
    { buyLabel: "Mua sắm quà tặng", copyPosition: "inset", learn: false },
  ),
  tile(
    "ipad",
    "iPad",
    "Nay với tốc độ của chip A16 và dung lượng lưu trữ khởi điểm gấp đôi.",
    "light",
    { image: heroIpad, mobile: heroIpadSmall, tall: heroIpadTall },
    { copyPosition: "side" },
  ),
];

export const SHOWCASE_GRID: HomeTile[] = [
  tile("airpods-pro-3", "AirPods Pro 3", "Chủ Động Khử Tiếng Ồn tai bạn chưa từng nghe.", "light", {
    image: airpods,
    mobile: airpodsSmall,
  }),
  tile("apple-watch", "Apple Watch Series 12", "Cảm biến nhịp tim tiên tiến nhất của Apple Watch.", "dark", {
    image: watch,
    mobile: watchSmall,
  }),
  tile("macbook-pro-proled", "MacBook Pro", "Màn hình PROLED XDR", "dark", {
    image: macbookProled,
    mobile: macbookProledSmall,
  }),
  tile("macbook-pro-m6", "MacBook Pro", "Phiên bản 14 inch nay với M6.", "dark", {
    image: macbookM6,
    mobile: macbookM6Small,
  }),
  tile("ipad-mini", "iPad mini", "Nhỏ mà tuyệt quá cỡ.", "light", { image: ipadMini, mobile: ipadMiniSmall }),
  tile("apple-tv", "Apple TV 4K", "Hình ảnh ấn tượng. Đơn giản không tưởng.", "light", {
    image: appleTv,
    mobile: appleTvSmall,
  }),
];
