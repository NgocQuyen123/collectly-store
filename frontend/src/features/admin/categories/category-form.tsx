"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import type { Category } from "@/features/categories/types";
import { createAdminCategory, updateAdminCategory, uploadAdminCategoryImage } from "../api";

const inputClass = "h-9 w-full rounded-[2px] border border-[#8c8f94] px-3 text-[13px] outline-none focus:border-[#2271b1] focus:ring-1 focus:ring-[#2271b1]";

export function CategoryForm({ category, onCancel, onSaveSuccess }: {
  category?: Category;
  onCancel: () => void;
  onSaveSuccess: (notice: string) => void;
}) {
  const [image, setImage] = useState(category?.image ?? "");
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState("");
  const previewRef = useRef("");
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [busyMessage, setBusyMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => () => { URL.revokeObjectURL(previewRef.current); }, []);

  function selectFile(nextFile: File | null) {
    URL.revokeObjectURL(previewRef.current);
    previewRef.current = nextFile ? URL.createObjectURL(nextFile) : "";
    setPreview(previewRef.current);
    setFile(nextFile);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busyMessage) return;
    const data = new FormData(event.currentTarget);
    setError("");
    try {
      let imageUrl = image.trim();
      if (file) {
        setBusyMessage("Đang tải ảnh lên Cloudinary…");
        imageUrl = (await uploadAdminCategoryImage(file)).url;
        setImage(imageUrl);
        selectFile(null);
        if (fileInputRef.current) fileInputRef.current.value = "";
      }
      setBusyMessage("Đang lưu danh mục…");
      const payload = {
        name: String(data.get("name") ?? "").trim(),
        slug: String(data.get("slug") ?? "").trim(),
        image: imageUrl,
        order: Number(data.get("order") || 0),
      };
      if (category) await updateAdminCategory(category._id, payload);
      else await createAdminCategory(payload);
      onSaveSuccess(category ? "Đã cập nhật danh mục." : "Đã tạo danh mục.");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Không thể lưu danh mục.");
    } finally {
      setBusyMessage("");
    }
  }

  return (
    <form className="w-full space-y-4" onSubmit={handleSubmit}>
      <div className="flex flex-wrap items-center gap-3 border-b border-[#c3c4c7] pb-3">
        <button className="rounded-[3px] border border-[#8c8f94] bg-white px-2.5 py-1 text-[13px] hover:border-[#2271b1] hover:text-[#2271b1] disabled:opacity-50" disabled={Boolean(busyMessage)} onClick={onCancel} type="button">← Quay lại danh sách</button>
        <h1 className="text-[22px] font-normal">{category ? "Chỉnh sửa danh mục" : "Thêm danh mục mới"}</h1>
      </div>
      {error && <div role="alert" className="border-l-4 border-[#d63638] bg-white p-4 text-[13px]"><p className="font-semibold text-[#d63638]">Lỗi khi lưu danh mục:</p><p>{error}</p></div>}
      {busyMessage && <p role="status" className="border-l-4 border-[#2271b1] bg-white p-4 text-[13px]">{busyMessage}</p>}
      <fieldset disabled={Boolean(busyMessage)} className="grid min-w-0 gap-5 lg:grid-cols-12">
        <div className="space-y-5 lg:col-span-8">
          <section className="space-y-4 border border-[#c3c4c7] bg-white p-5 shadow-xs">
            <label className="block text-[13px] font-semibold">Tên danh mục <span className="text-[#d63638]">*</span>
              <input className={`${inputClass} mt-1`} name="name" defaultValue={category?.name ?? ""} required />
            </label>
            <label className="block text-[13px] font-semibold">Đường dẫn tĩnh (Slug) <span className="text-[#d63638]">*</span>
              <input className={`${inputClass} mt-1`} name="slug" defaultValue={category?.slug ?? ""} placeholder="duong-dan" required />
            </label>
            <label className="block text-[13px] font-semibold">Thứ tự hiển thị
              <input className={`${inputClass} mt-1`} name="order" type="number" min="0" defaultValue={category?.order ?? 0} />
            </label>
          </section>
          <section className="border border-[#c3c4c7] bg-white shadow-xs">
            <h2 className="border-b border-[#dcdcde] px-4 py-3 text-[13px] font-semibold">Ảnh danh mục</h2>
            <div className="space-y-4 p-4">
              <label className="block text-[13px] font-semibold">Chọn file ảnh
                <input ref={fileInputRef} className="mt-2 block w-full text-[13px] font-normal" name="file" type="file" accept="image/jpeg,image/png,image/webp" onChange={(event) => selectFile(event.target.files?.[0] ?? null)} />
              </label>
              <p className="text-xs text-[#646970]">JPEG, PNG hoặc WebP, tối đa 5 MB. File đã chọn được ưu tiên khi lưu.</p>
              {file && <button className="text-[13px] text-[#b32d2e] hover:underline" type="button" onClick={() => { selectFile(null); if (fileInputRef.current) fileInputRef.current.value = ""; }}>Bỏ file đã chọn</button>}
              <label className="block text-[13px] font-semibold">URL hình ảnh (tùy chọn)
                <input className={`${inputClass} mt-1`} name="image" value={image} onChange={(event) => setImage(event.target.value)} placeholder="https://res.cloudinary.com/…/image/upload/…" />
              </label>
            </div>
          </section>
        </div>
        <div className="space-y-5 lg:col-span-4">
          <section className="border border-[#c3c4c7] bg-white shadow-xs">
            <h2 className="border-b border-[#dcdcde] px-4 py-3 text-[13px] font-semibold">Đăng danh mục</h2>
            <p className="p-4 text-[13px] text-[#50575e]">Danh mục sau khi lưu sẽ xuất hiện trên cửa hàng.</p>
            <div className="flex items-center justify-between border-t border-[#dcdcde] bg-[#f6f7f7] px-4 py-3">
              <button className="text-[13px] text-[#b32d2e] hover:underline" onClick={onCancel} type="button">Hủy bỏ</button>
              <button className="rounded-[3px] border border-[#2271b1] bg-[#2271b1] px-4 py-1.5 text-[13px] text-white hover:bg-[#135e96] disabled:opacity-50" type="submit">{busyMessage ? "Đang lưu…" : category ? "Cập nhật danh mục" : "Thêm danh mục"}</button>
            </div>
          </section>
          <section className="border border-[#c3c4c7] bg-white shadow-xs">
            <h2 className="border-b border-[#dcdcde] px-4 py-3 text-[13px] font-semibold">Xem trước ảnh</h2>
            <div className="p-4">
              {preview || image.trim() ? (
                // Local file previews use blob URLs; remote URLs can be pasted manually.
                // eslint-disable-next-line @next/next/no-img-element
                <img className="aspect-square w-full object-contain bg-[#f6f7f7]" src={preview || image.trim()} alt="Xem trước ảnh danh mục" />
              ) : <p className="bg-[#f6f7f7] p-8 text-center text-[13px] text-[#646970]">Chưa có ảnh danh mục</p>}
            </div>
          </section>
        </div>
      </fieldset>
    </form>
  );
}
