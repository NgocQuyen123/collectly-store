import type { Metadata } from "next";
import { StorePage } from "@/features/store/store-page";

export const metadata: Metadata = { title: "Cửa Hàng — Apple" };

export default function Page() {
  return <StorePage />;
}
