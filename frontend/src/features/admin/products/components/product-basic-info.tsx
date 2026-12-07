import { SlugEditor } from "./slug-editor";

type ProductBasicInfoProps = {
  name: string;
  slug: string;
  description: string;
  onNameChange: (name: string) => void;
  onSlugCommit: (slug: string) => void;
  onDescriptionChange: (description: string) => void;
};

const labelClassName = "mb-1 block text-[13px] font-semibold text-[#1d2327]";

/** Hộp thông tin chính: tên, slug, mô tả. */
export function ProductBasicInfo({
  name,
  slug,
  description,
  onNameChange,
  onSlugCommit,
  onDescriptionChange,
}: ProductBasicInfoProps) {
  return (
    <div className="space-y-3.5 border border-[#c3c4c7] bg-white p-4.5 shadow-xs">
      <div>
        <label className={labelClassName}>
          Tên sản phẩm <span className="text-[#d63638]">*</span>
        </label>
        <input
          type="text"
          value={name}
          onChange={(event) => onNameChange(event.target.value)}
          placeholder="VD: iPhone 17 Pro Max 256GB"
          className="h-10 w-full rounded-[2px] border border-[#8c8f94] px-3 text-[16px] font-medium outline-none focus:border-[#2271b1] focus:ring-1 focus:ring-[#2271b1]"
          required
        />
      </div>

      <SlugEditor slug={slug} productName={name} onCommit={onSlugCommit} />

      <div>
        <label className={labelClassName}>Mô tả sản phẩm (tùy chọn)</label>
        <textarea
          value={description}
          onChange={(event) => onDescriptionChange(event.target.value)}
          placeholder="Nhập giới thiệu chi tiết, công nghệ nổi bật, thiết kế, thông số..."
          rows={5}
          className="w-full rounded-[2px] border border-[#8c8f94] p-3 text-[13px] leading-relaxed outline-none focus:border-[#2271b1] focus:ring-1 focus:ring-[#2271b1]"
        />
      </div>
    </div>
  );
}
