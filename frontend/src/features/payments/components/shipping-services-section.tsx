import { ErrorMessage } from "@/components/feedback";
import { money } from "@/lib/format";
import type { ShippingQuote } from "../hooks/useShippingQuote";

/** Bước 2: chọn gói giao hàng ViettelPost. */
export function ShippingServicesSection({ shipping }: { shipping: ShippingQuote }) {
  const { services, selectedServiceCode, exactQuote } = shipping;

  return (
    <div className="border border-[var(--line)] bg-white p-6">
      <span className="eyebrow">2. DỊCH VỤ VẬN CHUYỂN VIETTELPOST</span>
      <h2 className="mt-2 text-2xl font-medium tracking-tight">Chọn gói giao hàng</h2>

      {shipping.error && (
        <div className="mt-3">
          <ErrorMessage>{shipping.error}</ErrorMessage>
        </div>
      )}

      {services.length === 0 ? (
        <p className="muted mt-3">
          Nhấn nút &ldquo;Lấy dịch vụ &amp; tính giá cước ViettelPost&rdquo; ở trên để hiển thị các gói giao hàng và
          cước phí.
        </p>
      ) : (
        <div className="mt-4 space-y-2.5">
          {services.map((service) => {
            const active = service.serviceCode === selectedServiceCode;
            return (
              <label
                key={service.serviceCode}
                className={`flex cursor-pointer items-start justify-between gap-4 border p-4 transition-colors ${
                  active ? "border-[#57722f] bg-[#edf5e0]" : "border-[var(--line)] bg-white hover:bg-[var(--paper)]"
                }`}
              >
                <div className="flex items-start gap-3">
                  <input
                    type="radio"
                    name="shippingService"
                    checked={active}
                    onChange={() => void shipping.selectService(service.serviceCode)}
                    className="mt-1"
                  />
                  <div>
                    <div className="text-sm font-semibold">
                      {service.serviceName}{" "}
                      <span className="text-xs font-normal text-[var(--muted)]">({service.serviceCode})</span>
                    </div>
                    <div className="mt-1 text-xs text-[var(--muted)]">
                      Thời gian dự kiến: {service.estimatedTime || "Theo ViettelPost"}
                    </div>
                  </div>
                </div>
                <strong className="text-sm">
                  {money.format(active && exactQuote ? exactQuote.moneyTotal : service.fee)}
                </strong>
              </label>
            );
          })}
        </div>
      )}
    </div>
  );
}
