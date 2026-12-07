export type UserAddress = {
  receiver: string;
  phone: string;
  detail: string;
  isDefault: boolean;
};

export type UserProfile = {
  _id: string;
  name: string;
  email: string;
  phone?: string;
  role: "customer" | "admin";
  addresses?: UserAddress[];
};
