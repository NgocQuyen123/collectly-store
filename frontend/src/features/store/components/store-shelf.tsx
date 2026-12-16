import type { StoreShelf as Shelf } from "../types";
import { CardScroller } from "./card-scroller";
import { StoreCard } from "./store-card";

/** Kệ thẻ: "Tiêu đề đậm. Phụ đề xám." rồi dải thẻ cuộn ngang. */
export function StoreShelf({ shelf }: { shelf: Shelf }) {
  return (
    <section id={shelf.anchor} className="store-shelf" aria-labelledby={`${shelf.id}-title`}>
      <div className="store-shelf-header">
        <h2 id={`${shelf.id}-title`}>{shelf.title}</h2> <span>{shelf.subtitle}</span>
      </div>
      <CardScroller label={shelf.title}>
        {shelf.columns.map((column) => (
          <div key={column.map((card) => card.id).join("+")} className="store-column">
            {column.map((card) => (
              <StoreCard key={card.id} card={card} />
            ))}
          </div>
        ))}
      </CardScroller>
    </section>
  );
}
