"use client";

import { money } from "@/lib/format";
import { useClipboard } from "../hooks/useClipboard";
import type { PaymentResponse } from "../types";

type TransferDetailsProps = Pick<PaymentResponse, "amount" | "bank" | "accountNumber" | "code">;

const CopyIcon = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path d="M8 3.75A2.25 2.25 0 0 1 10.25 1.5h8.5A2.25 2.25 0 0 1 21 3.75v10.5a2.25 2.25 0 0 1-2.25 2.25H17v1.75a2.25 2.25 0 0 1-2.25 2.25h-8.5A2.25 2.25 0 0 1 4 18.25V7.75A2.25 2.25 0 0 1 6.25 5.5H8V3.75zM9.5 5.5h5.25A2.25 2.25 0 0 1 17 7.75V15h1.75a.75.75 0 0 0 .75-.75V3.75a.75.75 0 0 0-.75-.75h-8.5a.75.75 0 0 0-.75.75V5.5zM6.25 7a.75.75 0 0 0-.75.75v10.5c0 .41.34.75.75.75h8.5a.75.75 0 0 0 .75-.75V7.75a.75.75 0 0 0-.75-.75h-8.5z" />
  </svg>
);

/** Thông tin chuyển khoản thủ công: số tiền, ngân hàng, số tài khoản, nội dung — mỗi mục có nút sao chép. */
export function TransferDetails({ amount, bank, accountNumber, code }: TransferDetailsProps) {
  const { copied, copy } = useClipboard();

  const copyButton = (key: string, value: string, label: string) => (
    <button
      type="button"
      className={copied === key ? "pay-copy copied" : "pay-copy"}
      onClick={() => copy(key, value)}
      aria-label={`Sao chép ${label}`}
    >
      {copied === key ? (
        "Đã chép"
      ) : (
        <>
          <CopyIcon />
          Sao chép
        </>
      )}
    </button>
  );

  return (
    <div className="pay-details">
      <div className="pay-amount">
        <span>Số tiền cần chuyển</span>
        <div className="pay-amount-row">
          <strong>{money.format(amount)}</strong>
          {copyButton("amount", String(amount), "số tiền")}
        </div>
      </div>

      <dl className="pay-fields">
        <div className="pay-field">
          <dt>Ngân hàng</dt>
          <dd>{bank}</dd>
        </div>
        {accountNumber && (
          <div className="pay-field">
            <dt>Số tài khoản</dt>
            <dd>
              <span>{accountNumber}</span>
              {copyButton("account", accountNumber, "số tài khoản")}
            </dd>
          </div>
        )}
        <div className="pay-field pay-field-highlight">
          <dt>Nội dung chuyển khoản</dt>
          <dd>
            <span>{code}</span>
            {copyButton("code", code, "nội dung chuyển khoản")}
          </dd>
        </div>
      </dl>

      <p className="pay-note">
        Chuyển <strong>đúng số tiền</strong> và giữ nguyên <strong>nội dung {code}</strong> để hệ thống tự xác nhận
        trong vài giây.
      </p>
    </div>
  );
}
