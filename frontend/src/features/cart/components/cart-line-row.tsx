import Link from "next/link";
import { Img } from "@/components/ui/img";
import { money } from "@/lib/format";
import { ISSUE_TEXT } from "../cart-lines";
import type { CartLine } from "../types";

type Props = {
  line: CartLine;
  selected: boolean;
  busy: boolean;
  onToggle: () => void;
  onQuantity: (quantity: number) => void;
  onRemove: () => void;
};

/** Một dòng trong giỏ: ảnh, tên, phiên bản, số lượng, giá, cảnh báo. */
export function CartLineRow({ line, selected, busy, onToggle, onQuantity, onRemove }: Props) {
  const variant = [line.color, line.storage].filter(Boolean).join(" · ");
  const maxQuantity = Math.max(1, Math.min(100, line.stock));
  return (
    <article className={`cart-line${line.available ? "" : " unavailable"}`}>
      <div className="row" style={{ alignItems: "flex-start" }}>
        <input
          type="checkbox"
          aria-label={`Chọn ${line.name} để thanh toán`}
          checked={selected}
          disabled={!line.available}
          onChange={onToggle}
          style={{ marginTop: 50 }}
        />
        <Link className="cart-line-media" href={`/san-pham/${line.productId}`}>
          {line.image ? <Img src={line.image} alt={line.name} /> : <span className="muted">{line.name.charAt(0)}</span>}
        </Link>
      </div>
      <div className="stack" style={{ gap: 8 }}>
        <h3>
          <Link href={`/san-pham/${line.productId}`}>{line.name}</Link>
        </h3>
        {variant && <p className="muted small">{variant}</p>}
        {line.issue && <p className="text-danger small">{ISSUE_TEXT[line.issue]}</p>}
        {line.priceChanged && line.previousPrice !== undefined && (
          <p className="small" style={{ color: "var(--orange)" }}>
            Giá đã thay đổi từ {money.format(line.previousPrice)} thành {money.format(line.price)}
          </p>
        )}
        <div className="row">
          <label className="row small">
            Số lượng
            <select
              className="select"
              style={{ width: "auto", minHeight: 36, padding: "4px 10px" }}
              value={Math.min(line.quantity, maxQuantity)}
              disabled={busy || line.issue === "discontinued" || line.issue === "out_of_stock"}
              onChange={(event) => onQuantity(Number(event.target.value))}
            >
              {Array.from({ length: maxQuantity }, (_, index) => index + 1).map((value) => (
                <option key={value} value={value}>
                  {value}
                </option>
              ))}
            </select>
          </label>
          <button type="button" className="text-link" disabled={busy} onClick={onRemove}>
            Xoá
          </button>
        </div>
      </div>
      <div className="cart-line-price">
        {money.format(line.lineTotal)}
        {line.compareAtPrice && line.compareAtPrice > line.price && (
          <div className="small muted">
            <del>{money.format(line.compareAtPrice * line.quantity)}</del>
          </div>
        )}
      </div>
    </article>
  );
}
