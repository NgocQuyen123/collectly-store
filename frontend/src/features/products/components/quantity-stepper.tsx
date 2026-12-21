type StepperProps = { value: number; max: number; onChange: (value: number) => void; disabled?: boolean };

/** Bộ tăng/giảm số lượng trong giới hạn tồn kho. */
export function QuantityStepper({ value, max, onChange, disabled }: StepperProps) {
  return (
    <div className="stepper" aria-label="Số lượng">
      <button
        type="button"
        aria-label="Giảm số lượng"
        disabled={disabled || value <= 1}
        onClick={() => onChange(value - 1)}
      >
        −
      </button>
      <span aria-live="polite">{value}</span>
      <button
        type="button"
        aria-label="Tăng số lượng"
        disabled={disabled || value >= max}
        onClick={() => onChange(value + 1)}
      >
        +
      </button>
    </div>
  );
}
