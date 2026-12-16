import type { StoreShelfCardDto } from './dto/store-shelf.dto';

/** Thẻ quảng bá trả về cho frontend (cũng là dạng lưu trong `store_shelves.cards`). */
export type StoreShelfCardView = {
  eyebrow?: string;
  title: string;
  subtitle?: string;
  image: string;
  href?: string;
  theme: 'light' | 'dark';
  showArrow: boolean;
  wide: boolean;
  position: number;
};

/** Chuẩn hoá thẻ từ form admin: cắt khoảng trắng, bỏ chuỗi rỗng, xếp theo vị trí. */
export function normalizeShelfCards(
  cards: StoreShelfCardDto[] = [],
): StoreShelfCardView[] {
  return cards
    .map((card) => ({
      eyebrow: card.eyebrow?.trim() || undefined,
      title: card.title.trim(),
      subtitle: card.subtitle?.trim() || undefined,
      image: card.image.trim(),
      href: card.href?.trim() || undefined,
      theme: card.theme ?? 'light',
      showArrow: card.showArrow ?? false,
      wide: card.wide ?? false,
      position: card.position,
    }))
    .sort((a, b) => a.position - b.position);
}
