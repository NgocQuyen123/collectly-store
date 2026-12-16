import type { ShippingServiceOption } from "@/features/shipping/api";
import { money } from "@/lib/format";

type Props = {
  services: ShippingServiceOption[];
  serviceCode: string;
  onSelect: (code: string) => void;
  fallbackName?: string;
  fallbackTime?: string;
};

/** Bước 2: chọn dịch vụ vận chuyển ViettelPost. */
export function ShippingStep({ services, serviceCode, onSelect, fallbackName, fallbackTime }: Props) {
  return (
    <section className="checkout-step">
      <h2>Phương thức vận chuyển</h2>
      {services.length === 0 ? (
        <div className="choice-card selected">
          <span className="choice-title">{fallbackName || "Giao hàng tiêu chuẩn (ViettelPost)"}</span>
          <span className="choice-sub">{fallbackTime || "Thời gian dự kiến 2–5 ngày"}</span>
        </div>
      ) : (
        <div className="choice-list" role="radiogroup" aria-label="Dịch vụ vận chuyển">
          {services.map((service) => (
            <label
              key={service.serviceCode}
              className={`choice-card${service.serviceCode === serviceCode ? " selected" : ""}`}
            >
              <input
                type="radio"
                name="service"
                hidden
                checked={service.serviceCode === serviceCode}
                onChange={() => onSelect(service.serviceCode)}
              />
              <span className="row-between choice-title">
                <span>{service.serviceName}</span>
                <span>{money.format(service.fee)}</span>
              </span>
              <span className="choice-sub">{service.estimatedTime || "Thời gian giao theo ViettelPost"}</span>
            </label>
          ))}
        </div>
      )}
    </section>
  );
}
