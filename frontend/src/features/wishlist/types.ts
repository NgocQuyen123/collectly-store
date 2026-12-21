export type WishlistItem = {
  _id: string;
  name: string;
  slug: string;
  image?: string;
  minPrice: number;
  inStock: boolean;
  available: boolean;
  ratingAvg?: number;
};
