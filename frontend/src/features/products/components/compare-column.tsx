import Link from "next/link";
import { Img } from "@/components/ui/img";
import { priceText, productColors, productImage } from "../compare-model";
import type { Product } from "../types";

type CompareColumnProps = {
  slot: number;
  id: string;
  product: Product | null;
  pending: boolean;
  options: Product[];
  chosen: string[];
  onPick: (id: string) => void;
};

/** Một cột ở phần đầu trang so sánh: chọn sản phẩm bằng dropdown, ảnh, màu, giá, nút mua. */
export function CompareColumn({ slot, id, product, pending, options, chosen, onPick }: CompareColumnProps) {
  const image = product ? productImage(product) : undefined;
  const hasOption = options.some((option) => option._id === id);
  return (
    <div className="cmp-col">
      <label className="cmp-select">
        <span className="visually-hidden">Chọn sản phẩm thứ {slot + 1}</span>
        <select value={id} onChange={(event) => onPick(event.target.value)}>
          <option value="">Chọn một sản phẩm</option>
          {product && !hasOption && <option value={id}>{product.name}</option>}
          {options.map((option) => (
            <option key={option._id} value={option._id} disabled={option._id !== id && chosen.includes(option._id)}>
              {option.name}
            </option>
          ))}
        </select>
        <svg className="cmp-select-chevron" viewBox="0 0 12 8" aria-hidden="true">
          <path d="M1 1.5 6 6.5l5-5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
        </svg>
      </label>

      {product ? (
        <>
          <Link className="cmp-image" href={`/san-pham/${product._id}`} aria-label={product.name}>
            {image ? <Img src={image} alt="" /> : <span className="cmp-image-empty" />}
          </Link>
          <ul className="cmp-swatches" aria-label="Màu sắc">
            {productColors(product).map((color) => (
              <li key={color.name} title={color.name} style={{ background: color.hex }}>
                <span className="visually-hidden">{color.name}</span>
              </li>
            ))}
          </ul>
          <h2 className="cmp-name">{product.name}</h2>
          <p className="cmp-price">{priceText(product)}</p>
          <div className="cmp-actions">
            <Link className="button button-primary" href={`/san-pham/${product._id}`}>
              Mua
            </Link>
            <Link className="text-link cmp-more" href={`/san-pham/${product._id}`}>
              Tìm hiểu thêm ›
            </Link>
          </div>
        </>
      ) : (
        <div className="cmp-empty" role={pending ? "status" : undefined}>
          <span className="cmp-image-empty" aria-hidden="true" />
          <p>
            {pending ? "Đang tải sản phẩm…" : id ? "Sản phẩm không còn khả dụng." : "Chọn một sản phẩm để so sánh."}
          </p>
        </div>
      )}
    </div>
  );
}
