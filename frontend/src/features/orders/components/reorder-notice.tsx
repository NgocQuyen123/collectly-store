import Link from "next/link";
import { InfoMessage } from "@/components/feedback";
import type { ReorderResult } from "../types";

/** Kết quả "Mua lại": đã thêm bao nhiêu, sản phẩm nào bị bỏ qua hoặc giảm số lượng. */
export function ReorderNotice({ result }: { result: ReorderResult }) {
  return (
    <InfoMessage>
      {result.added > 0
        ? `Đã thêm ${result.added} sản phẩm vào giỏ theo giá hiện tại. `
        : "Không thêm được sản phẩm nào. "}
      {result.skipped.length > 0 && `Đã hết hàng hoặc ngừng bán: ${result.skipped.join(", ")}. `}
      {result.limited.length > 0 && `Số lượng được giới hạn theo tồn kho: ${result.limited.join(", ")}. `}
      {result.added > 0 && (
        <Link className="text-link" href="/gio-hang">
          Xem giỏ hàng
        </Link>
      )}
    </InfoMessage>
  );
}
