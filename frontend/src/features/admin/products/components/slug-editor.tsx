import { useSlugEditor } from "../hooks/useSlugEditor";

type SlugEditorProps = {
  slug: string;
  productName: string;
  onCommit: (slug: string) => void;
};

/** Thanh "Đường dẫn tĩnh": hiển thị slug, bấm "Chỉnh sửa" để sửa inline. */
export function SlugEditor({ slug, productName, onCommit }: SlugEditorProps) {
  const editor = useSlugEditor(slug, productName, onCommit);

  return (
    <div className="flex flex-wrap items-center gap-1.5 rounded-[2px] border border-[#dcdcde] bg-[#fbfbfb] p-2 text-[12px] text-[#50575e]">
      <span className="font-medium text-[#1d2327]">Đường dẫn tĩnh (Slug):</span>
      <span>/products/</span>
      {editor.isEditing ? (
        <div className="flex items-center gap-1">
          <input
            type="text"
            value={editor.draft}
            onChange={(event) => editor.setDraft(event.target.value)}
            className="h-6 rounded-[2px] border border-[#8c8f94] px-1.5 font-mono text-[12px] outline-none focus:border-[#2271b1]"
          />
          <button
            type="button"
            onClick={editor.save}
            className="cursor-pointer rounded-[2px] border border-[#2271b1] bg-[#2271b1] px-2 py-0.5 text-white hover:bg-[#135e96]"
          >
            OK
          </button>
          <button
            type="button"
            onClick={editor.cancel}
            className="cursor-pointer rounded-[2px] border border-[#8c8f94] px-2 py-0.5 hover:bg-[#f0f0f1]"
          >
            Hủy
          </button>
        </div>
      ) : (
        <div className="flex items-center gap-2">
          <strong className="font-mono text-[#2271b1]">{slug || "chua-tao-slug"}</strong>
          <button
            type="button"
            onClick={editor.start}
            className="cursor-pointer rounded-[2px] border border-[#c3c4c7] bg-white px-2 py-0.5 text-[11px] text-[#2c3338] hover:border-[#2271b1] hover:text-[#2271b1]"
          >
            Chỉnh sửa
          </button>
        </div>
      )}
    </div>
  );
}
