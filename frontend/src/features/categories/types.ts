export type Category = {
  _id: string;
  name: string;
  slug: string;
  parentId?: string | null;
  image?: string;
  order?: number;
};

/** URL thân thiện SEO của trang danh mục, kiểu trang Cửa Hàng: `/cua-hang/mac`, `/cua-hang/iphone`. */
export const categoryPath = (category: Pick<Category, "slug">) => `/cua-hang/${encodeURIComponent(category.slug)}`;
