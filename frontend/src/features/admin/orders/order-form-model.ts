import type { OrderAddress, OrderItem } from "@/features/orders/types";
import { variantLabel, type VariantOption } from "../hooks/useVariantSearch";

/** Một dòng hàng đang soạn (tạo đơn tay / sửa đơn); số lượng giữ dạng chuỗi để gõ thoải mái. */
export type DraftLine = {
  productId: string;
  sku: string;
  name: string;
  variantLabel: string;
  image?: string;
  /** Giá hiển thị: dòng cũ giữ giá lúc đặt, dòng mới lấy giá hiện tại (backend tính lại khi lưu). */
  price: number;
  /** Tồn kho lúc chọn (dòng mới); dòng cũ không cần. */
  stock?: number;
  quantity: string;
  /** Dòng đã có trong đơn trước khi sửa. */
  existing?: boolean;
};

export const MAX_ORDER_LINES = 50;
const MAX_QUANTITY = 100;

export function addDraftLine(lines: DraftLine[], variant: VariantOption): DraftLine[] {
  if (lines.some((line) => line.sku === variant.sku))
    return lines.map((line) =>
      line.sku === variant.sku
        ? { ...line, quantity: String(Math.min(MAX_QUANTITY, (Number(line.quantity) || 0) + 1)) }
        : line,
    );
  if (lines.length >= MAX_ORDER_LINES) return lines;
  return [
    ...lines,
    {
      productId: variant.productId,
      sku: variant.sku,
      name: variant.name,
      variantLabel: variantLabel(variant),
      image: variant.image,
      price: variant.price,
      stock: variant.stock,
      quantity: "1",
    },
  ];
}

/** Dòng hàng của đơn hiện có → dòng soạn thảo (giữ giá cũ). */
export const linesFromOrder = (items: OrderItem[]): DraftLine[] =>
  items.map((item) => ({
    productId: item.productId,
    sku: item.sku,
    name: item.name,
    variantLabel: [item.color, item.storage].filter(Boolean).join(" · "),
    image: item.image,
    price: item.price,
    quantity: String(item.quantity),
    existing: true,
  }));

const validQuantity = (value: string) => {
  const quantity = Number(value);
  return Number.isInteger(quantity) && quantity >= 1 && quantity <= MAX_QUANTITY;
};

export function itemsInput(lines: DraftLine[]): {
  items?: { productId: string; sku: string; quantity: number }[];
  error?: string;
} {
  if (!lines.length) return { error: "Đơn cần ít nhất 1 sản phẩm." };
  const invalid = lines.find((line) => !validQuantity(line.quantity));
  if (invalid) return { error: `${invalid.sku}: số lượng phải là số nguyên từ 1 đến ${MAX_QUANTITY}.` };
  return {
    items: lines.map((line) => ({ productId: line.productId, sku: line.sku, quantity: Number(line.quantity) })),
  };
}

export const draftSubtotal = (lines: DraftLine[]) =>
  lines.reduce((sum, line) => sum + (validQuantity(line.quantity) ? line.price * Number(line.quantity) : 0), 0);

/** Ô tiền tuỳ chọn: rỗng → undefined (để hệ thống tự tính), sai định dạng → null. */
export function optionalMoney(value: string): number | undefined | null {
  if (value.trim() === "") return undefined;
  const amount = Number(value);
  return Number.isSafeInteger(amount) && amount >= 0 ? amount : null;
}

export type AddressDraft = {
  receiver: string;
  phone: string;
  detail: string;
  provinceId?: number;
  provinceName?: string;
  districtId?: number;
  wardId?: number;
  wardName?: string;
};

export const EMPTY_ADDRESS: AddressDraft = { receiver: "", phone: "", detail: "" };

export const addressFromOrder = (address: OrderAddress): AddressDraft => ({ ...address });

/** Địa chỉ giao tận nơi đủ để tính phí ship: người nhận, SĐT, số nhà, tỉnh, phường. */
export const addressComplete = (address: AddressDraft) =>
  !!(address.receiver.trim() && address.phone.trim() && address.detail.trim() && address.provinceId && address.wardId);

export function addressError(address: AddressDraft) {
  if (!address.receiver.trim()) return "Vui lòng nhập tên người nhận.";
  if (!/^(0|\+84)\d{9,10}$/.test(address.phone.replace(/[\s.-]/g, ""))) return "Số điện thoại người nhận không hợp lệ.";
  if (!address.provinceId) return "Vui lòng chọn Tỉnh / Thành phố.";
  if (!address.wardId) return "Vui lòng chọn Phường / Xã.";
  if (!address.detail.trim()) return "Vui lòng nhập số nhà, tên đường.";
  return undefined;
}

/** Bỏ trường rỗng trước khi gửi lên backend (DTO không nhận chuỗi rỗng cho số). */
export const addressPayload = (address: AddressDraft) => ({
  receiver: address.receiver.trim(),
  phone: address.phone.trim(),
  detail: address.detail.trim(),
  ...(address.provinceId ? { provinceId: address.provinceId, provinceName: address.provinceName } : {}),
  ...(address.districtId ? { districtId: address.districtId } : {}),
  ...(address.wardId ? { wardId: address.wardId, wardName: address.wardName } : {}),
});
