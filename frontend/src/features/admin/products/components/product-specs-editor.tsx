import { createLocalId } from "../product-form-model";
import type { SpecRow } from "../types";
import { adminFieldClassName, adminSecondaryButtonClassName } from "../../components/form-styles";

const SUGGESTED = [
  "Màn hình",
  "Chip",
  "RAM",
  "Bộ nhớ trong",
  "Camera",
  "Pin",
  "Hệ điều hành",
  "Kết nối",
  "Trọng lượng",
  "Bảo hành",
];

/** Bảng thông số kỹ thuật (tên – giá trị), hiển thị ở trang chi tiết và dùng khi so sánh. */
export function ProductSpecsEditor({ specs, onChange }: { specs: SpecRow[]; onChange: (specs: SpecRow[]) => void }) {
  const patch = (id: string, change: Partial<SpecRow>) =>
    onChange(specs.map((spec) => (spec.id === id ? { ...spec, ...change } : spec)));
  const unused = SUGGESTED.filter((name) => !specs.some((spec) => spec.name.trim() === name));

  return (
    <div className="border border-[#c3c4c7] bg-white shadow-xs">
      <div className="border-b border-[#dcdcde] px-4 py-3 text-[13px] font-semibold text-[#1d2327]">
        Thông số kỹ thuật
      </div>
      <div className="space-y-2 p-4 text-[13px]">
        {specs.length === 0 && (
          <p className="text-[#646970]">Chưa có thông số. Thêm từng dòng hoặc chọn gợi ý bên dưới.</p>
        )}
        {specs.map((spec) => (
          <div key={spec.id} className="grid grid-cols-[minmax(0,2fr)_minmax(0,3fr)_auto] gap-2">
            <input
              className={adminFieldClassName}
              placeholder="Tên thông số"
              aria-label="Tên thông số"
              value={spec.name}
              maxLength={80}
              onChange={(event) => patch(spec.id, { name: event.target.value })}
            />
            <input
              className={adminFieldClassName}
              placeholder="Giá trị"
              aria-label="Giá trị"
              value={spec.value}
              maxLength={300}
              onChange={(event) => patch(spec.id, { value: event.target.value })}
            />
            <button
              type="button"
              aria-label="Xoá dòng"
              className="px-2 text-[#b32d2e] hover:underline"
              onClick={() => onChange(specs.filter((item) => item.id !== spec.id))}
            >
              Xoá
            </button>
          </div>
        ))}
        <div className="flex flex-wrap items-center gap-2 pt-1">
          <button
            type="button"
            className={adminSecondaryButtonClassName}
            onClick={() => onChange([...specs, { id: createLocalId(), name: "", value: "" }])}
          >
            + Thêm dòng
          </button>
          {unused.slice(0, 6).map((name) => (
            <button
              key={name}
              type="button"
              className="rounded-full border border-[#dcdcde] px-2 py-0.5 text-[12px] text-[#2271b1] hover:border-[#2271b1]"
              onClick={() => onChange([...specs, { id: createLocalId(), name, value: "" }])}
            >
              + {name}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
