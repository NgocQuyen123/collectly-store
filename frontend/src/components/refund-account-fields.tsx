import { BANK_NAMES } from "@/lib/bank-names";

type Account = { bankName: string; accountNumber: string; accountName: string };

/** Ô nhập tài khoản ngân hàng nhận tiền hoàn (huỷ đơn đã thanh toán, trả hàng). */
export function RefundAccountFields({
  value,
  onChange,
}: {
  value: Account;
  onChange: (patch: Partial<Account>) => void;
}) {
  return (
    <>
      <label className="field">
        <span className="field-label">Ngân hàng</span>
        <input
          className="input"
          placeholder="Chọn hoặc nhập, ví dụ: Vietcombank"
          list="refund-bank-names"
          value={value.bankName}
          maxLength={120}
          onChange={(event) => onChange({ bankName: event.target.value })}
        />
        <datalist id="refund-bank-names">
          {BANK_NAMES.map((name) => (
            <option key={name} value={name} />
          ))}
        </datalist>
      </label>
      <div className="field-grid">
        <label className="field">
          <span className="field-label">Số tài khoản</span>
          <input
            className="input"
            inputMode="numeric"
            value={value.accountNumber}
            maxLength={40}
            onChange={(event) => onChange({ accountNumber: event.target.value.replace(/\s/g, "") })}
          />
        </label>
        <label className="field">
          <span className="field-label">Chủ tài khoản</span>
          <input
            className="input"
            value={value.accountName}
            maxLength={120}
            onChange={(event) => onChange({ accountName: event.target.value.toUpperCase() })}
          />
        </label>
      </div>
    </>
  );
}
