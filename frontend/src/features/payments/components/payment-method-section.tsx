import type { PaymentMethod } from "@/features/payments/api";
import type { ShippingQuote } from "../hooks/useShippingQuote";

const options: { value: PaymentMethod; title: string; description: string }[] = [
  {
    value: "bank",
    title: "Thanh toán Online (QR SePay)",
    description: "Cộng cả tiền hàng và cước vận chuyển ngay khi quét QR; ViettelPost thu hộ 0đ.",
  },
  {
    value: "cod",
    title: "Thanh toán khi nhận hàng (COD)",
    description:
      "Theo chuẩn ViettelPost: không tạo QR online; truyền MONEY_COLLECTION = tiền hàng để tính cước và phụ phí thu hộ.",
  },
];

/** Bước 3: chọn chuyển khoản QR hoặc COD (đổi phương thức sẽ tính lại cước). */
export function PaymentMethodSection({ shipping }: { shipping: ShippingQuote }) {
  return (
    <div className="border border-[var(--line)] bg-white p-6">
      <span className="eyebrow">3. PHƯƠNG THỨC THANH TOÁN</span>
      <h2 className="mt-2 text-2xl font-medium tracking-tight">Chọn cách thanh toán</h2>

      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        {options.map((option) => {
          const checked = shipping.paymentMethod === option.value;
          return (
            <label
              key={option.value}
              className={`cursor-pointer border p-4 ${
                checked ? "border-[#57722f] bg-[#edf5e0]" : "border-[var(--line)]"
              }`}
            >
              <div className="flex items-center gap-2 font-semibold">
                <input
                  type="radio"
                  name="paymentMethod"
                  checked={checked}
                  onChange={() => void shipping.changePaymentMethod(option.value)}
                />
                <span>{option.title}</span>
              </div>
              <p className="mt-2 text-xs text-[var(--muted)]">{option.description}</p>
            </label>
          );
        })}
      </div>
    </div>
  );
}
