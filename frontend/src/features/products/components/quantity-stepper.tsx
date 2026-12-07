type QuantityStepperProps = {
  quantity: number;
  onDecrease: () => void;
  onIncrease: () => void;
};

const buttonClassName = "h-8 w-8 border border-[#dedfd7] bg-white text-sm";

export function QuantityStepper({ quantity, onDecrease, onIncrease }: QuantityStepperProps) {
  return (
    <div className="mb-4 flex items-center justify-between border-b border-[var(--line)] pb-4 text-xs">
      <span className="font-semibold text-[#5d6259]">Số lượng</span>
      <div className="flex items-center gap-2">
        <button type="button" className={buttonClassName} onClick={onDecrease} aria-label="Giảm số lượng">
          −
        </button>
        <span className="w-8 text-center font-semibold">{quantity}</span>
        <button type="button" className={buttonClassName} onClick={onIncrease} aria-label="Tăng số lượng">
          +
        </button>
      </div>
    </div>
  );
}
