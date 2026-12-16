/** Vùng địa lý và bảng phí dự phòng khi API ViettelPost lỗi (UC14 3a, UC29) — hàm thuần. */

export type Region = 'north' | 'central' | 'south';

export type FallbackFees = {
  intraProvince: number;
  intraRegion: number;
  interRegion: number;
  /** Phụ phí mỗi 500g vượt quá 500g đầu. */
  extraPer500g: number;
};

export const DEFAULT_FALLBACK_FEES: FallbackFees = {
  intraProvince: 22_000,
  intraRegion: 30_000,
  interRegion: 38_000,
  extraPer500g: 5_000,
};

const NORTH = [
  'ha noi',
  'hai phong',
  'quang ninh',
  'bac ninh',
  'bac giang',
  'hung yen',
  'hai duong',
  'thai binh',
  'nam dinh',
  'ha nam',
  'ninh binh',
  'vinh phuc',
  'phu tho',
  'thai nguyen',
  'bac kan',
  'cao bang',
  'lang son',
  'tuyen quang',
  'ha giang',
  'lao cai',
  'yen bai',
  'lai chau',
  'dien bien',
  'son la',
  'hoa binh',
];
const CENTRAL = [
  'thanh hoa',
  'nghe an',
  'ha tinh',
  'quang binh',
  'quang tri',
  'hue',
  'da nang',
  'quang nam',
  'quang ngai',
  'binh dinh',
  'phu yen',
  'khanh hoa',
  'ninh thuan',
  'binh thuan',
  'kon tum',
  'gia lai',
  'dak lak',
  'dak nong',
  'lam dong',
];

export function normalizeName(value: string) {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/gi, 'd')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
}

export function regionOf(provinceName?: string): Region | undefined {
  if (!provinceName) return undefined;
  const name = normalizeName(provinceName);
  if (NORTH.some((item) => name.includes(item))) return 'north';
  if (CENTRAL.some((item) => name.includes(item))) return 'central';
  return name ? 'south' : undefined;
}

/** Phí dự phòng theo nội tỉnh / nội vùng / liên vùng và khối lượng. */
export function fallbackShippingFee(
  fees: FallbackFees,
  sender: { provinceId?: number; provinceName?: string },
  receiver: { provinceId?: number; provinceName?: string },
  weightGram: number,
) {
  const sameProvince =
    (sender.provinceId && sender.provinceId === receiver.provinceId) ||
    (sender.provinceName &&
      receiver.provinceName &&
      normalizeName(sender.provinceName) ===
        normalizeName(receiver.provinceName));
  const senderRegion = regionOf(sender.provinceName);
  const base = sameProvince
    ? fees.intraProvince
    : senderRegion && senderRegion === regionOf(receiver.provinceName)
      ? fees.intraRegion
      : fees.interRegion;
  const extraSteps = Math.max(0, Math.ceil((weightGram - 500) / 500));
  return base + extraSteps * fees.extraPer500g;
}
