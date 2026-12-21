import { Img } from "@/components/ui/img";
import { money } from "@/lib/format";
import { MetaBox } from "../../components/meta-box";
import type { AdminOrderDetail } from "../types";
import { InfoRow } from "./info-row";

/** Sản phẩm trong đơn và phần tính tiền. */
export function OrderItemsBox({ order }: { order: AdminOrderDetail }) {
  const quantity = order.items.reduce((sum, item) => sum + item.quantity, 0);
  return (
    <MetaBox title={`Sản phẩm (${quantity})`}>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[520px] text-left">
          <thead>
            <tr className="border-b border-[#dcdcde] text-[#646970]">
              <th className="py-2 font-normal">Sản phẩm</th>
              <th className="py-2 text-right font-normal">Đơn giá</th>
              <th className="py-2 text-right font-normal">SL</th>
              <th className="py-2 text-right font-normal">Thành tiền</th>
            </tr>
          </thead>
          <tbody>
            {order.items.map((item) => (
              <tr key={item.sku} className="border-b border-[#f0f0f1]">
                <td className="py-2">
                  <div className="flex items-center gap-3">
                    {item.image ? (
                      <Img src={item.image} alt="" className="size-12 object-contain" />
                    ) : (
                      <span className="size-12 bg-[#f0f0f1]" />
                    )}
                    <div>
                      <div className="font-medium">{item.name}</div>
                      <div className="text-[12px] text-[#646970]">
                        {[item.sku, item.color, item.storage].filter(Boolean).join(" · ")}
                        {item.weight ? ` · ${item.weight} g` : ""}
                      </div>
                    </div>
                  </div>
                </td>
                <td className="py-2 text-right">{money.format(item.price)}</td>
                <td className="py-2 text-right">{item.quantity}</td>
                <td className="py-2 text-right font-medium">{money.format(item.price * item.quantity)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="ml-auto mt-3 max-w-md">
        <InfoRow label="Tạm tính">{money.format(order.subtotal ?? 0)}</InfoRow>
        {order.discount > 0 && (
          <InfoRow label={`Giảm giá ${order.couponCode ?? ""}`}>−{money.format(order.discount)}</InfoRow>
        )}
        {order.shippingDiscount ? (
          <>
            <InfoRow label="Phí ship gốc">{money.format(order.shippingFeeOriginal ?? 0)}</InfoRow>
            <InfoRow label={`Giảm phí ship (${order.shippingRuleName ?? "quy tắc"})`}>
              −{money.format(order.shippingDiscount)}
            </InfoRow>
          </>
        ) : null}
        <InfoRow label="Phí vận chuyển">{money.format(order.shippingFee ?? 0)}</InfoRow>
        <InfoRow label="Tổng cộng">
          <strong className="text-[15px]">{money.format(order.totalPrice)}</strong>
        </InfoRow>
      </div>
    </MetaBox>
  );
}
