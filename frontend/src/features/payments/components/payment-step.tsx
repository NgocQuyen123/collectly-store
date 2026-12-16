import type { PaymentMethod } from "../types";

const METHODS: { value: PaymentMethod; title: string; description: string }[] = [
  {
    value: "bank",
    title: "Chuyển khoản ngân hàng (VietQR)",
    description: "Quét mã QR, hệ thống tự xác nhận trong vài giây. Đơn giữ trong 30 phút.",
  },
  { value: "cod", title: "Thanh toán khi nhận hàng (COD)", description: "Trả tiền mặt cho nhân viên giao hàng." },
];

/** Bước 3: phương thức thanh toán + ghi chú. */
export function PaymentStep({
  value,
  onChange,
  note,
  onNote,
}: {
  value: PaymentMethod;
  onChange: (value: PaymentMethod) => void;
  note: string;
  onNote: (value: string) => void;
}) {
  return (
    <section className="checkout-step">
      <h2>Thanh toán</h2>
      <div className="choice-list" role="radiogroup" aria-label="Phương thức thanh toán">
        {METHODS.map((method) => (
          <label key={method.value} className={`choice-card${value === method.value ? " selected" : ""}`}>
            <input
              type="radio"
              name="payment"
              hidden
              checked={value === method.value}
              onChange={() => onChange(method.value)}
            />
            <span className="choice-title">{method.title}</span>
            <span className="choice-sub">{method.description}</span>
          </label>
        ))}
      </div>
      <label className="field" style={{ marginTop: 16 }}>
        <span className="field-label">Ghi chú cho cửa hàng (không bắt buộc)</span>
        <textarea
          className="textarea"
          maxLength={500}
          value={note}
          placeholder="Ví dụ: giao giờ hành chính"
          onChange={(event) => onNote(event.target.value)}
        />
      </label>
    </section>
  );
}
