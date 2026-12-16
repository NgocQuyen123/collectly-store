/** Thư mục ảnh trên Cloudinary hiện trong thư viện (khớp `MEDIA_FOLDERS` của backend); "" = tất cả. */
export type MediaFolder = "" | "library" | "products" | "categories" | "brands" | "banners" | "uploads";

export const MEDIA_FOLDER_TABS: { value: MediaFolder; label: string }[] = [
  { value: "", label: "Tất cả" },
  { value: "library", label: "Thư viện" },
  { value: "products", label: "Sản phẩm" },
  { value: "categories", label: "Danh mục" },
  { value: "brands", label: "Thương hiệu" },
  { value: "banners", label: "Banner" },
  { value: "uploads", label: "Tải lên khác" },
];

/** Tên hiển thị của thư mục Cloudinary (`collectly-store/products` → "Sản phẩm"). */
export function folderLabel(folder?: string) {
  const name = folder?.split("/").pop();
  if (name === "customer-uploads") return "Tải lên khác";
  return MEDIA_FOLDER_TABS.find((tab) => tab.value && tab.value === name)?.label ?? folder ?? "—";
}

/** Một ảnh trong thư viện. Ảnh vừa tải lên chưa có đủ thông tin (kích thước, dung lượng) cho tới khi tải lại. */
export type MediaItem = {
  publicId: string;
  url: string;
  folder?: string;
  format?: string;
  width?: number;
  height?: number;
  bytes?: number;
  createdAt?: string;
};

export type MediaPage = { items: MediaItem[]; total: number; nextCursor?: string };

/** Ảnh thu nhỏ qua biến đổi URL của Cloudinary (cắt vuông, nén tự động); URL khác giữ nguyên. */
export function thumbUrl(url: string, size = 300) {
  if (!url.includes("res.cloudinary.com") || !url.includes("/image/upload/")) return url;
  return url.replace("/image/upload/", `/image/upload/c_fill,w_${size},h_${size},q_auto,f_auto/`);
}

export function fileName(item: MediaItem) {
  const name = item.publicId.split("/").pop() ?? item.publicId;
  return item.format ? `${name}.${item.format}` : name;
}

export function formatBytes(bytes?: number) {
  if (!bytes) return "—";
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
