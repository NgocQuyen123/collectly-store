"use client";

import { useState } from "react";
import { Img } from "@/components/ui/img";
import { adminSecondaryButtonClassName } from "../../components/form-styles";

type Props = { qrUrl: string; content: string; bankName?: string };

/** Mã VietQR hoàn tiền: quét bằng app ngân hàng, số tài khoản + số tiền + nội dung (có mã đơn) đã điền sẵn. */
export function RefundQrBox({ qrUrl, content, bankName }: Props) {
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const copy = () => {
    void navigator.clipboard?.writeText(content).then(() => {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    });
  };

  if (failedUrl === qrUrl) {
    return (
      <p className="rounded-[2px] border border-[#dba617] bg-[#fcf9e8] p-3 text-[#996800]">
        Không tạo được mã QR
        {bankName ? ` (ngân hàng “${bankName}” chưa được nhận diện)` : ""}. Hãy chuyển khoản thủ công theo thông tin ở
        trên và ghi nội dung <strong>{content}</strong>.
      </p>
    );
  }

  return (
    <div className="flex items-start gap-4 rounded-[2px] border border-[#dcdcde] p-3">
      <Img
        src={qrUrl}
        alt={`Mã QR hoàn tiền, nội dung ${content}`}
        loading="eager"
        className="size-44 shrink-0 border border-[#dcdcde] bg-white object-contain"
        onError={() => setFailedUrl(qrUrl)}
      />
      <div className="space-y-2">
        <p className="font-semibold">Quét mã để chuyển tiền cho khách</p>
        <p className="text-[#646970]">
          Mở app ngân hàng → quét QR. Tài khoản nhận, số tiền và nội dung đã được điền sẵn, bạn chỉ cần kiểm tra rồi xác
          nhận chuyển.
        </p>
        <p>
          Nội dung chuyển khoản: <strong className="font-mono">{content}</strong>
        </p>
        <button type="button" className={adminSecondaryButtonClassName} onClick={copy}>
          {copied ? "Đã sao chép" : "Sao chép nội dung"}
        </button>
      </div>
    </div>
  );
}
