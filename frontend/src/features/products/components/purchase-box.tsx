import { ErrorMessage, SuccessMessage } from "@/components/feedback";
import { money } from "@/lib/format";
import { discountPercent, variantSummary } from "../product-display";
import type { ProductVariant } from "../types";
import { QuantityStepper } from "./quantity-stepper";

type PurchaseBoxProps = {
  productName: string;
  variant?: ProductVariant;
  quantity: number;
  stock: number;
  onQuantity: (value: number) => void;
  busy: boolean;
  canBuy: boolean;
  feedback: { type: "success" | "error"; text: string } | null;
  onAddToCart: () => void;
  onBuyNow: () => void;
};

const TruckIcon = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path d="M3 6.5A1.5 1.5 0 0 1 4.5 5h9A1.5 1.5 0 0 1 15 6.5V8h2.6a1.5 1.5 0 0 1 1.2.6l2 2.7a1.5 1.5 0 0 1 .3.9V16a1.5 1.5 0 0 1-1.5 1.5h-.8a2.5 2.5 0 0 1-4.9 0H9.2a2.5 2.5 0 0 1-4.9 0h-.8A1.5 1.5 0 0 1 2 16V7.5c0-.6.4-1 1-1zm1 1V15.6a2.5 2.5 0 0 1 4.6.4h4.4V7H4.5a.5.5 0 0 0-.5.5zM15 9.5V16h.3a2.5 2.5 0 0 1 4.4-.4h.3v-3.4l-1.9-2.5a.5.5 0 0 0-.4-.2H15zM6.8 16.5a1 1 0 1 0 0 2 1 1 0 0 0 0-2zm10.7 0a1 1 0 1 0 0 2 1 1 0 0 0 0-2z" />
  </svg>
);

/** Hộp mua kiểu Apple: phiên bản đang chọn, giá, tình trạng kho, số lượng, hai nút mua và thông tin giao hàng. */
export function PurchaseBox(props: PurchaseBoxProps) {
  const { productName, variant, quantity, stock, busy, canBuy, feedback } = props;
  const discount = variant ? discountPercent(variant.price, variant.compareAtPrice) : 0;
  const summary = variantSummary(variant);
  return (
    <section className="pdp-buy" aria-label="Mua sản phẩm">
      <p className="pdp-buy-name">
        {productName}
        {summary && <span>{summary}</span>}
      </p>
      {variant && (
        <p className="pdp-buy-price">
          {money.format(variant.price)}
          {discount > 0 && (
            <>
              <del>{money.format(variant.compareAtPrice ?? 0)}</del>
              <span className="pdp-buy-discount">Giảm {discount}%</span>
            </>
          )}
        </p>
      )}
      <p className={`pdp-stock ${stock > 0 ? "in-stock" : "out-of-stock"}`}>
        {stock > 0 ? (stock <= 5 ? `Chỉ còn ${stock} sản phẩm` : "Còn hàng") : "Tạm hết hàng phiên bản này"}
      </p>
      <div className="pdp-buy-quantity">
        <span>Số lượng</span>
        <QuantityStepper value={quantity} max={Math.max(1, stock)} onChange={props.onQuantity} disabled={!canBuy} />
      </div>
      <div className="pdp-buy-actions">
        <button
          type="button"
          className="button button-primary button-wide"
          disabled={!canBuy || busy}
          onClick={props.onBuyNow}
        >
          Mua ngay
        </button>
        <button
          type="button"
          className="button button-outline button-wide"
          disabled={!canBuy || busy}
          onClick={props.onAddToCart}
        >
          {busy ? "Đang thêm…" : "Thêm vào giỏ hàng"}
        </button>
      </div>
      {feedback?.type === "success" && <SuccessMessage>{feedback.text}</SuccessMessage>}
      {feedback?.type === "error" && <ErrorMessage>{feedback.text}</ErrorMessage>}
      <ul className="pdp-perks">
        <li>
          <TruckIcon />
          <span>
            <strong>Giao hàng toàn quốc</strong>
            Qua ViettelPost. Phí vận chuyển tính theo địa chỉ ở bước thanh toán; nhiều khu vực được miễn phí.
          </span>
        </li>
      </ul>
    </section>
  );
}
