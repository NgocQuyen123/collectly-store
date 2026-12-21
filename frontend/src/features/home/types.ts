export type BannerPosition = "hero" | "promo";
export type BannerTheme = "light" | "dark";

export type Banner = {
  _id: string;
  title: string;
  subtitle?: string;
  image: string;
  mobileImage?: string;
  link?: string;
  ctaLabel?: string;
  position: BannerPosition;
  theme: BannerTheme;
  sortOrder: number;
  isActive: boolean;
  startsAt?: string | null;
  endsAt?: string | null;
  createdAt?: string;
};

/** Một ô tràn ngang / ô lưới ở trang chủ — dựng từ banner hoặc ô trưng bày mặc định. */
export type HomeTile = {
  id: string;
  title: string;
  subtitle?: string;
  image?: string;
  mobileImage?: string;
  /** Ảnh cao hơn cho màn hình máy tính cao ≥ 776px (ô cao 692px). */
  tallImage?: string;
  theme: BannerTheme;
  /** `cover`: ảnh banner phủ kín ô; `anchored`: ảnh neo đáy, cao bằng ô, căn giữa ngang (ảnh trưng bày). */
  fit: "cover" | "anchored";
  /**
   * Vị trí khối chữ: mặc định ở trên, căn giữa. `inset`: giữa nửa dưới ô (ô chữ nhật trống giữa ảnh ghép);
   * `side`: bên phải, căn giữa dọc (chỉ trên máy tính, màn hẹp quay về mặc định).
   */
  copyPosition?: "inset" | "side";
  /** Bỏ trống thì không có nút "Tìm hiểu thêm". */
  learnHref?: string;
  buyHref?: string;
  buyLabel: string;
};

/** Một slide của băng chuyền cuối trang chủ: ảnh nền phủ kín, nút + dòng mô tả ở góc dưới trái. */
export type GallerySlide = {
  id: string;
  title: string;
  genre: string;
  tagline: string;
  image: string;
  /** Ảnh dọc cho điện thoại (≤ 734px). */
  mobileImage: string;
  href: string;
  ctaLabel: string;
};
