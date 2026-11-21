export type UserProfile = {
  _id: string;
  name: string;
  email: string;
  phone?: string;
  role: "customer" | "admin";
};
