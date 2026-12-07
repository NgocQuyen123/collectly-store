import type { StandardOptionDef } from "./types";

/** Danh sách thông số cấu hình chuẩn hoá cho biến thể, kèm giá trị gợi ý. */
export const STANDARD_OPTIONS: StandardOptionDef[] = [
  {
    key: "ram",
    label: "Bộ nhớ RAM",
    presets: ["4GB", "6GB", "8GB", "12GB", "16GB", "18GB", "24GB", "32GB", "36GB", "48GB", "64GB", "96GB", "128GB"],
  },
  {
    key: "storage",
    label: "Dung lượng (Storage / SSD)",
    presets: ["64GB", "128GB", "256GB", "512GB", "1TB", "2TB", "4TB", "8TB"],
  },
  {
    key: "cpu",
    label: "Vi xử lý (Chip / CPU)",
    presets: [
      "Apple M3",
      "Apple M3 Pro",
      "Apple M3 Max",
      "Apple M4",
      "Apple M4 Pro",
      "Apple M4 Max",
      "Apple A18 Pro",
      "Apple A18",
      "Apple A17 Pro",
      "Snapdragon 8 Gen 3",
      "Snapdragon 8 Elite",
      "Intel Core Ultra 7",
      "Intel Core Ultra 9",
    ],
  },
  {
    key: "screen",
    label: "Màn hình (Kích thước / Loại)",
    presets: [
      "6.1 inch OLED",
      "6.3 inch OLED",
      "6.7 inch Super Retina XDR",
      "6.9 inch Super Retina XDR",
      "10.9 inch Liquid Retina",
      "11 inch Ultra Retina XDR",
      "13 inch Ultra Retina XDR",
      "13.6 inch Liquid Retina",
      "14.2 inch Liquid Retina XDR",
      "15.3 inch Liquid Retina",
      "16.2 inch Liquid Retina XDR",
    ],
  },
  {
    key: "connectivity",
    label: "Kết nối mạng / SIM",
    presets: ["Wi-Fi", "Wi-Fi + 5G", "Wi-Fi + Cellular", "eSIM", "Dual SIM (eSIM + Nano-SIM)", "2 Nano-SIM"],
  },
  {
    key: "gpu",
    label: "Card đồ họa (GPU)",
    presets: ["8-core GPU", "10-core GPU", "14-core GPU", "16-core GPU", "18-core GPU", "30-core GPU", "40-core GPU"],
  },
];

export const findStandardOption = (key: string) => STANDARD_OPTIONS.find((option) => option.key === key);
