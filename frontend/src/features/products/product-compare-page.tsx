"use client";

import Link from "next/link";
import { Img } from "@/components/ui/img";
import { money } from "@/lib/format";
import { useCompareSearch, useProductCompare } from "./hooks/useProductCompare";
import type { Product } from "./types";

export function ProductComparePage() {
  const compare = useProductCompare();
  const specs = [...new Map(compare.products?.flatMap((product) =>
    product?.specs?.map((spec) => [spec.name.trim().toLowerCase(), spec.name.trim()] as const) ?? [],
  )).entries()];
  return (
    <main className="page-shell section product-compare">
      <header className="page-heading"><h1>So sánh sản phẩm</h1><p>Chọn tối đa ba sản phẩm để xem giá và thông số cạnh nhau.</p></header>
      <div className="compare-grid">
        {compare.ids.map((id, index) => (
          <CompareSlot key={index} index={index} id={id} product={compare.products?.[index]} loading={compare.loading}
            chosen={compare.ids} onPick={(productId) => compare.setProduct(index, productId)} />
        ))}
      </div>
      {compare.products && compare.products.filter(Boolean).length >= 2 && (
        <div className="compare-table-wrap">
          <table className="compare-table">
            <caption>Thông số sản phẩm</caption>
            <thead><tr><th scope="col">Thông số</th>{compare.products.map((product) => product && <th scope="col" key={product._id}>{product.name}</th>)}</tr></thead>
            <tbody>
              <tr><th scope="row">Giá từ</th>{compare.products.map((product) => product && <td key={product._id}>{price(product)}</td>)}</tr>
              <tr><th scope="row">Màu sắc</th>{compare.products.map((product) => product && <td key={product._id}>{[...new Set(product.variants.map((variant) => variant.color?.name).filter(Boolean))].join(", ") || "—"}</td>)}</tr>
              {specs.map(([key, label]) => <tr key={key}><th scope="row">{label}</th>{compare.products?.map((product) => product && <td key={product._id}>{product.specs?.find((spec) => spec.name.trim().toLowerCase() === key)?.value ?? "—"}</td>)}</tr>)}
            </tbody>
          </table>
        </div>
      )}
    </main>
  );
}

function price(product: Product) {
  return product.variants.length ? money.format(Math.min(...product.variants.map((variant) => variant.price))) : "—";
}

function CompareSlot({ id, product, index, loading, chosen, onPick }: {
  id: string; product?: Product | null; index: number; loading: boolean; chosen: string[]; onPick: (id: string) => void;
}) {
  const { search, setSearch, results } = useCompareSearch();
  const image = product?.coverImage || product?.variants[0]?.color?.images[0]?.url;
  return (
    <section className="card card-padded stack">
      <label className="field"><span className="field-label">Sản phẩm {index + 1}</span>
        <input className="input" type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Tìm theo tên" />
      </label>
      {search.trim().length >= 2 && (
        <div className="compare-results">
          {results.loading && <p>Đang tìm sản phẩm…</p>}
          {results.error && <p role="alert">{results.error}</p>}
          {results.data?.length === 0 && <p>Không tìm thấy sản phẩm.</p>}
          {results.data?.map((item) => (
            <button key={item._id} type="button" disabled={chosen.includes(item._id)} onClick={() => { onPick(item._id); setSearch(""); }}>
              {item.name}{chosen.includes(item._id) ? " · Đã chọn" : ""}
            </button>
          ))}
        </div>
      )}
      {id && !product && <p role="status">{loading ? "Đang tải sản phẩm…" : "Sản phẩm không còn khả dụng."}</p>}
      {product && <>
        {image && <Img className="compare-image" src={image} alt={product.name} />}
        <Link className="text-link" href={`/san-pham/${product._id}`}>{product.name}</Link>
        <strong>{price(product)}</strong>
      </>}
      {id && <button className="button button-secondary" type="button" onClick={() => onPick("")}>Bỏ chọn</button>}
    </section>
  );
}
