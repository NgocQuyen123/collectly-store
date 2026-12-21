/** Thư mục gốc của mọi ảnh do website tải lên Cloudinary. */
export const MEDIA_ROOT = 'collectly-store';

/** Thư mục ảnh admin tải thẳng vào thư viện (không gắn với sản phẩm/danh mục nào). */
export const LIBRARY_FOLDER = `${MEDIA_ROOT}/library`;

/**
 * Các thư mục hiện trong thư viện ảnh admin. Ảnh đại diện khách (`avatars`) là dữ liệu cá nhân
 * nên không hiện ở đây.
 */
export const MEDIA_FOLDERS = {
  library: LIBRARY_FOLDER,
  products: `${MEDIA_ROOT}/products`,
  categories: `${MEDIA_ROOT}/categories`,
  brands: `${MEDIA_ROOT}/brands`,
  banners: `${MEDIA_ROOT}/banners`,
  uploads: `${MEDIA_ROOT}/customer-uploads`,
} as const;

export type MediaFolderKey = keyof typeof MEDIA_FOLDERS;
export const MEDIA_FOLDER_KEYS = Object.keys(MEDIA_FOLDERS) as MediaFolderKey[];

const HIDDEN_FOLDER = `${MEDIA_ROOT}/avatars`;

/** Biểu thức Search API: một thư mục cụ thể, hoặc mọi thư mục của website trừ ảnh đại diện. */
export function mediaSearchExpression(folder?: MediaFolderKey) {
  if (folder) return `folder="${MEDIA_FOLDERS[folder]}"`;
  return `folder:${MEDIA_ROOT}/* AND -folder="${HIDDEN_FOLDER}"`;
}

/** Chỉ cho xoá ảnh nằm trong các thư mục của thư viện (không xoá ảnh đại diện hay ảnh ngoài website). */
export function isDeletablePublicId(publicId: string) {
  return Object.values(MEDIA_FOLDERS).some((folder) =>
    publicId.startsWith(`${folder}/`),
  );
}
