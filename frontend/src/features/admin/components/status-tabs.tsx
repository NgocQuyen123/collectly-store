type Tab = { value: string; label: string; count?: number };

/** Bộ lọc dạng "Tất cả (12) | Chờ xác nhận (3) | …" của WordPress. */
export function StatusTabs({
  tabs,
  value,
  onChange,
}: {
  tabs: Tab[];
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <ul className="mb-3 flex flex-wrap items-center gap-x-1 text-[13px] text-[#646970]">
      {tabs.map((tab, index) => (
        <li key={tab.value || "all"} className="flex items-center gap-1">
          {index > 0 && <span className="text-[#c3c4c7]">|</span>}
          <button
            type="button"
            onClick={() => onChange(tab.value)}
            aria-current={value === tab.value ? "true" : undefined}
            className={`cursor-pointer transition-colors ${
              value === tab.value
                ? "font-semibold text-[#1d2327]"
                : "text-[#2271b1] hover:text-[#0a4b78] hover:underline"
            }`}
          >
            {tab.label}
            {tab.count !== undefined && <span className="ml-1 text-[#50575e]">({tab.count})</span>}
          </button>
        </li>
      ))}
    </ul>
  );
}
