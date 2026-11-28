export type Session = {
  accessToken: string;
  user: { id: string; name: string; email?: string; role: "customer" | "admin" };
};
