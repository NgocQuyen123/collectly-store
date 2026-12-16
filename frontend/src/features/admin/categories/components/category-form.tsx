"use client";

import type { Category } from "@/features/categories/types";
import { MetaBox } from "../../components/meta-box";
import { useCategoryForm } from "../hooks/useCategoryForm";
import { CategoryImageFields } from "./category-image-fields";

const inputClassName =
  "mt-1 h-9 w-full rounded-[2px] border border-[#8c8f94] px-3 text-[13px] outline-none focus:border-[#2271b1] focus:ring-1 focus:ring-[#2271b1]";
const labelClassName = "block text-[13px] font-semibold";
const requiredMark = <span className="text-[#d63638]">*</span>;

type CategoryFormProps = {
  category?: Category;
  /** Toàn bộ danh mục — để chọn danh mục cha (chỉ 2 cấp). */
  categories: Category[];
  onCancel: () => void;
  onSaveSuccess: (notice: string) => void;
};

/** Form tạo/sửa danh mục: trường văn bản là uncontrolled, ảnh do `useCategoryImage` quản lý. */
export function CategoryForm({ category, categories, onCancel, onSaveSuccess }: CategoryFormProps) {
  const hasChildren = Boolean(category && categories.some((item) => item.parentId === category._id));
  const parentOptions = categories.filter((item) => !item.parentId && item._id !== category?._id);
  const { image, busyMessage, error, handleSubmit } = useCategoryForm(category, onSaveSuccess);
  const { url, file, fileInputRef, displayUrl, setUrl, selectFile, clearFile } = image;
  const busy = Boolean(busyMessage);

  return (
    <form className="w-full space-y-4" onSubmit={handleSubmit}>
      <div className="flex flex-wrap items-center gap-3 border-b border-[#c3c4c7] pb-3">
        <button
          className="rounded-[3px] border border-[#8c8f94] bg-white px-2.5 py-1 text-[13px] hover:border-[#2271b1] hover:text-[#2271b1] disabled:opacity-50"
          disabled={busy}
          onClick={onCancel}
          type="button"
        >
          ← Quay lại danh sách
        </button>
        <h1 className="text-[22px] font-normal">{category ? "Chỉnh sửa danh mục" : "Thêm danh mục mới"}</h1>
      </div>

      {error && (
        <div role="alert" className="border-l-4 border-[#d63638] bg-white p-4 text-[13px]">
          <p className="font-semibold text-[#d63638]">Lỗi khi lưu danh mục:</p>
          <p>{error}</p>
        </div>
      )}
      {busyMessage && (
        <p role="status" className="border-l-4 border-[#2271b1] bg-white p-4 text-[13px]">
          {busyMessage}
        </p>
      )}

      <fieldset disabled={busy} className="grid min-w-0 gap-5 lg:grid-cols-12">
        <div className="space-y-5 lg:col-span-8">
          <section className="space-y-4 border border-[#c3c4c7] bg-white p-5 shadow-xs">
            <label className={labelClassName}>
              Tên danh mục {requiredMark}
              <input className={inputClassName} name="name" defaultValue={category?.name ?? ""} required />
            </label>
            <label className={labelClassName}>
              Đường dẫn tĩnh (Slug) {requiredMark}
              <input
                className={inputClassName}
                name="slug"
                defaultValue={category?.slug ?? ""}
                placeholder="duong-dan"
                required
              />
            </label>
            <label className={labelClassName}>
              Danh mục cha
              <select
                className={inputClassName}
                name="parentId"
                defaultValue={category?.parentId ?? ""}
                disabled={hasChildren}
              >
                <option value="">— Không có (danh mục gốc) —</option>
                {parentOptions.map((parent) => (
                  <option key={parent._id} value={parent._id}>
                    {parent.name}
                  </option>
                ))}
              </select>
              <span className="mt-1 block text-[12px] font-normal text-[#646970]">
                {hasChildren
                  ? "Danh mục đang có danh mục con nên phải là danh mục gốc."
                  : "Sản phẩm chỉ gắn vào danh mục con. Danh mục gốc dùng để nhóm trên menu."}
              </span>
            </label>
            <label className={labelClassName}>
              Thứ tự hiển thị
              <input
                className={inputClassName}
                name="order"
                type="number"
                min="0"
                defaultValue={category?.order ?? 0}
              />
            </label>
          </section>
          <MetaBox title="Ảnh danh mục" bodyClassName="space-y-4 p-4">
            <CategoryImageFields
              url={url}
              hasFile={Boolean(file)}
              fileInputRef={fileInputRef}
              inputClassName={inputClassName}
              labelClassName={labelClassName}
              onUrlChange={setUrl}
              onSelectFile={selectFile}
              onClearFile={clearFile}
            />
          </MetaBox>
        </div>

        <div className="space-y-5 lg:col-span-4">
          <MetaBox
            title="Đăng danh mục"
            footer={
              <>
                <button className="text-[13px] text-[#b32d2e] hover:underline" onClick={onCancel} type="button">
                  Hủy bỏ
                </button>
                <button
                  className="rounded-[3px] border border-[#2271b1] bg-[#2271b1] px-4 py-1.5 text-[13px] text-white hover:bg-[#135e96] disabled:opacity-50"
                  type="submit"
                >
                  {busy ? "Đang lưu…" : category ? "Cập nhật danh mục" : "Thêm danh mục"}
                </button>
              </>
            }
          >
            <p className="text-[13px] text-[#50575e]">Danh mục sau khi lưu sẽ xuất hiện trên cửa hàng.</p>
          </MetaBox>
          <MetaBox title="Xem trước ảnh">
            {displayUrl ? (
              // Ảnh có thể là blob (file vừa chọn) hoặc URL dán tay nên không dùng next/image.
              // eslint-disable-next-line @next/next/no-img-element
              <img
                className="aspect-square w-full bg-[#f6f7f7] object-contain"
                src={displayUrl}
                alt="Xem trước ảnh danh mục"
              />
            ) : (
              <p className="bg-[#f6f7f7] p-8 text-center text-[13px] text-[#646970]">Chưa có ảnh danh mục</p>
            )}
          </MetaBox>
        </div>
      </fieldset>
    </form>
  );
}
