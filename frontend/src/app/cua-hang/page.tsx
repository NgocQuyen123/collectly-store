import type { Metadata } from "next";
import { StorePage } from "@/features/store/store-page";

export const metadata: Metadata = { title: "Cửa Hàng — Collectly Store" };

export default function Page() {
  return <StorePage />;
}
