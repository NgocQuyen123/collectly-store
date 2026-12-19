"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { useApiQuery } from "@/lib/use-api-query";
import { useDebouncedValue } from "@/lib/use-debounced-value";
import { useAdminAction } from "../../hooks/useAdminAction";
import type { VariantOption } from "../../hooks/useVariantSearch";
import { adminOrderPath, changeOrderStatus, createManualOrder, quoteManualOrder } from "../api";
import { createInput, quoteInput, type ManualOrderDraft } from "../manual-order-model";
import { addDraftLine, EMPTY_ADDRESS, type AddressDraft } from "../order-form-model";
import type { ManualCustomer, ManualOrderInput } from "../types";

const INITIAL: ManualOrderDraft = {
  customer: null,
  newCustomer: { name: "", phone: "", email: "" },
  lines: [],
  deliveryMethod: "shipping",
  address: EMPTY_ADDRESS,
  paymentMethod: "cod",
  paid: false,
  confirm: true,
  handedOver: false,
  channel: "phone",
  discount: "",
  shippingFee: "",
  note: "",
};

/** Màn tạo đơn thủ công: giữ bản nháp, xem trước tiền (tự gọi lại khi đổi), tạo đơn. */
export function useManualOrderForm() {
  const router = useRouter();
  const action = useAdminAction();
  const [draft, setDraft] = useState<ManualOrderDraft>(INITIAL);
  /** Đã tạo xong, đang chuyển trang → khoá nút để không tạo trùng. */
  const [created, setCreated] = useState(false);
  const update = (patch: Partial<ManualOrderDraft>) => setDraft((current) => ({ ...current, ...patch }));

  const input = quoteInput(draft);
  const quoteKey = useDebouncedValue(input ? JSON.stringify(input) : "", 400);
  const quote = useApiQuery(quoteKey ? `manual-quote:${quoteKey}` : null, () =>
    quoteManualOrder(JSON.parse(quoteKey) as ManualOrderInput),
  );
  const quoteCurrent = !!input && quoteKey === JSON.stringify(input) && !quote.loading;

  return {
    draft,
    update,
    action,
    submitting: action.busy || created,
    quote: input ? quote.data : undefined,
    quoteError: input ? quote.error : undefined,
    quoteLoading: !!input && !quoteCurrent,
    selectCustomer(customer: ManualCustomer | null) {
      setDraft((current) => {
        if (!customer) return { ...current, customer: null };
        const saved = customer.address;
        // Điền sẵn địa chỉ mặc định của khách nếu ô địa chỉ còn trống.
        const address: AddressDraft =
          current.address.receiver || current.address.detail
            ? current.address
            : saved
              ? { ...saved }
              : { ...EMPTY_ADDRESS, receiver: customer.name, phone: customer.phone ?? "" };
        return { ...current, customer, address };
      });
    },
    setAddress: (patch: Partial<AddressDraft>) =>
      setDraft((current) => ({ ...current, address: { ...current.address, ...patch } })),
    addLine: (variant: VariantOption) =>
      setDraft((current) => ({ ...current, lines: addDraftLine(current.lines, variant) })),
    setQuantity: (sku: string, quantity: string) =>
      setDraft((current) => ({
        ...current,
        lines: current.lines.map((line) => (line.sku === sku ? { ...line, quantity } : line)),
      })),
    removeLine: (sku: string) =>
      setDraft((current) => ({ ...current, lines: current.lines.filter((line) => line.sku !== sku) })),
    async submit() {
      const checked = createInput(draft);
      if (!checked.input) {
        action.setNotice({ tone: "error", text: checked.error ?? "Thông tin đơn chưa đủ." });
        return;
      }
      const payload = checked.input;
      const handOver = draft.handedOver && draft.deliveryMethod === "pickup";
      const order = await action.run(() => createManualOrder(payload));
      if (!order) return;
      setCreated(true);
      // Mua tại quầy: giao luôn cho khách (đơn đã xác nhận → "Đã giao", COD được ghi nhận đã thu tiền).
      // Lỗi bước này không chặn: đơn đã tạo, nhân viên bấm "Khách đã nhận hàng" ở trang chi tiết.
      if (handOver) await changeOrderStatus(order._id, "delivered", "Khách nhận hàng tại quầy").catch(() => undefined);
      router.push(adminOrderPath(order._id));
    },
  };
}
