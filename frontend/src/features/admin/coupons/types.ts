export type CouponType = "percent" | "fixed";

export type Coupon = {
  _id: string;
  code: string;
  description: string;
  type: CouponType;
  value: number;
  maxDiscount?: number | null;
  minOrderValue: number;
  startsAt?: string | null;
  endsAt?: string | null;
  totalLimit?: number | null;
  perUserLimit: number;
  usedCount: number;
  isActive: boolean;
  createdAt: string;
};

export type CouponInput = Omit<Coupon, "_id" | "usedCount" | "createdAt">;

export type CouponStats = {
  coupon: Coupon;
  used: number;
  released: number;
  totalDiscount: number;
  recent: { _id: string; orderCode?: string; discount: number; status: "active" | "released"; createdAt: string }[];
};
