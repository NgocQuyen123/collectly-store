export type Category = {
  _id: string;
  name: string;
  slug: string;
  parentId?: string | null;
  image?: string;
  order?: number;
};
