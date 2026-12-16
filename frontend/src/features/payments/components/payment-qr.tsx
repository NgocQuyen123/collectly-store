import { Img } from "@/components/ui/img";

const URGENT_SECONDS = 120;
const pad = (value: number) => String(value).padStart(2, "0");

type PaymentQrProps = {
  qrUrl?: string;
  code: string;
  secondsLeft: number;
};

/** Mã VietQR trong khung trắng + trạng thái chờ + đồng hồ đếm ngược hạn thanh toán. */
export function PaymentQr({ qrUrl, code, secondsLeft }: PaymentQrProps) {
  const urgent = secondsLeft <= URGENT_SECONDS;
  return (
    <div className="pay-qr">
      <div className="pay-qr-frame">
        {qrUrl ? (
          <Img src={qrUrl} alt={`Mã VietQR thanh toán đơn ${code}`} loading="eager" />
        ) : (
          <span className="pay-qr-missing">Chưa tạo được mã QR. Bạn có thể chuyển khoản theo thông tin bên cạnh.</span>
        )}
      </div>
      <p className="pay-status">
        <span className="pay-status-dot" aria-hidden="true" />
        Đang chờ thanh toán
      </p>
      <div className={urgent ? "pay-countdown urgent" : "pay-countdown"} role="timer" aria-live="off">
        <span>Mã hết hạn sau</span>
        <strong>
          {pad(Math.floor(secondsLeft / 60))}:{pad(secondsLeft % 60)}
        </strong>
      </div>
    </div>
  );
}
