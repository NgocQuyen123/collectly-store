"use client";

import Link from "next/link";
import { requestOpenChat } from "@/lib/chat-events";
import { CompareColumn } from "./components/compare-column";
import { CompareSpecs, CompareStickyBar } from "./components/compare-specs";
import { buildCompareSections } from "./compare-model";
import { useCompareStickyBar } from "./hooks/useCompareStickyBar";
import { useProductCompare } from "./hooks/useProductCompare";

/** So sánh tối đa 3 sản phẩm cạnh nhau, bố cục theo trang "So sánh iPhone" của Apple. */
export function ProductComparePage() {
  const compare = useProductCompare();
  const { sentinelRef, stuck } = useCompareStickyBar();
  const chosen = compare.ids.filter(Boolean);
  const filled = compare.products.filter(Boolean).length;
  const sections = buildCompareSections(compare.products);

  return (
    <main className="cmp-page">
      <header className="cmp-hero">
        <h1>So sánh các sản phẩm</h1>
        <div className="cmp-hero-actions">
          <Link className="button button-primary" href="/cua-hang">
            Mua sắm
          </Link>
          <p>
            Giúp bạn lựa chọn.{" "}
            <button type="button" className="text-link" onClick={requestOpenChat}>
              Chat với chuyên gia ›
            </button>
          </p>
        </div>
      </header>

      <div className="cmp-cols cmp-pickers">
        {compare.ids.map((id, slot) => (
          <CompareColumn
            key={slot}
            slot={slot}
            id={id}
            product={compare.products[slot]}
            pending={compare.pending[slot]}
            options={compare.options}
            chosen={chosen}
            onPick={(productId) => compare.setProduct(slot, productId)}
          />
        ))}
      </div>

      <div ref={sentinelRef} aria-hidden="true" />

      {filled >= 2 ? (
        <div className="cmp-specs-wrap">
          <CompareStickyBar products={compare.products} visible={stuck} />
          <CompareSpecs sections={sections} products={compare.products} />
        </div>
      ) : (
        <p className="cmp-hint">Chọn ít nhất hai sản phẩm để xem thông số cạnh nhau.</p>
      )}
    </main>
  );
}
