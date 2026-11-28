"use client";

import { useEffect, useState } from "react";
import type { Category } from "@/features/categories/types";
import { uploadAdminProductImage } from "@/features/admin/api";
import { CategoryTree } from "./category-tree";
import { VariantAccordion } from "./variant-accordion";
import type { ImageItem, ProductFormState } from "./types";
import { formatVND, slugify } from "./types";

interface ProductFormProps {
  initialData?: ProductFormState;
  editingId?: string;
  categories: Category[];
  createdAt?: string;
  updatedAt?: string;
  onCancel: () => void;
  onSaveSuccess: (notice: string) => void;
  saveAction: (payload: any) => Promise<any>;
}

export function ProductForm({
  initialData,
  editingId,
  categories,
  createdAt,
  updatedAt,
  onCancel,
  onSaveSuccess,
  saveAction,
}: ProductFormProps) {
  const isEditing = Boolean(editingId);

  // Form state
  const [formData, setFormData] = useState<ProductFormState>(() => {
    if (initialData) return initialData;
    return {
      name: "",
      slug: "",
      categoryId: "",
      description: "",
      isActive: true,
      variants: [
        {
          id: Math.random().toString(36).slice(2),
          sku: "",
          price: 0,
          stock: 0,
          options: [],
          color: {
            name: "",
            hex: "#000000",
            images: [],
          },
          isExpanded: true,
        },
      ],
    };
  });

  const [slugManuallyEdited, setSlugManuallyEdited] = useState(isEditing);
  const [isEditingSlug, setIsEditingSlug] = useState(false);
  const [slugInputValue, setSlugInputValue] = useState(formData.slug);
  const [busyMessage, setBusyMessage] = useState("");
  const [errorMessage, setErrorMessage] = useState("");

  function handleNameChange(name: string) {
    setFormData((prev) => {
      const nextSlug = slugManuallyEdited ? prev.slug : slugify(name);
      return { ...prev, name, slug: nextSlug };
    });
  }

  function handleSaveSlug() {
    const clean = slugify(slugInputValue || formData.name);
    setFormData((prev) => ({ ...prev, slug: clean }));
    setSlugInputValue(clean);
    setSlugManuallyEdited(true);
    setIsEditingSlug(false);
  }

  // Revoke object URLs on component unmount to prevent memory leaks
  useEffect(() => {
    return () => {
      formData.variants.forEach((v) => {
        v.color.images.forEach((img) => {
          if (img.file) {
            URL.revokeObjectURL(img.url);
          }
        });
      });
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function validateForm(): string | null {
    if (!formData.name.trim()) return "Vui lòng nhập tên sản phẩm.";
    if (!formData.slug.trim()) return "Vui lòng nhập đường dẫn tĩnh (slug).";
    if (!formData.categoryId) return "Vui lòng chọn một danh mục sản phẩm hợp lệ.";

    const cat = categories.find((c) => c._id === formData.categoryId);
    if (!cat || !cat.parentId) {
      return "Sản phẩm chỉ được thuộc danh mục con, không được chọn danh mục cha.";
    }

    if (!formData.variants || formData.variants.length === 0) {
      return "Sản phẩm cần có ít nhất một phiên bản.";
    }

    const skuSet = new Set<string>();
    for (let i = 0; i < formData.variants.length; i++) {
      const v = formData.variants[i];
      const sku = v.sku.trim();
      if (!sku) return `Biến thể #${i + 1} chưa có mã SKU.`;
      if (skuSet.has(sku)) return `Mã SKU "${sku}" bị trùng lặp giữa các biến thể.`;
      skuSet.add(sku);

      if (v.price < 0 || isNaN(v.price)) return `Giá của biến thể "${sku}" không hợp lệ.`;
      if (v.stock < 0 || isNaN(v.stock)) return `Tồn kho của biến thể "${sku}" không hợp lệ.`;

      if (!v.color.name.trim()) return `Vui lòng nhập tên màu cho biến thể "${sku}".`;
      if (!/^#[0-9a-fA-F]{6}$/.test(v.color.hex)) {
        return `Mã màu "${v.color.hex}" của biến thể "${sku}" không đúng định dạng #RRGGBB (VD: #e3e4e5).`;
      }

      if (!v.color.images || v.color.images.length === 0) {
        return `Biến thể "${sku}" cần ít nhất một hình ảnh.`;
      }
    }

    return null;
  }

  async function handleSubmit() {
    setErrorMessage("");
    const validationError = validateForm();
    if (validationError) {
      setErrorMessage(validationError);
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }

    try {
      setBusyMessage("Đang kiểm tra và tải ảnh lên Cloudinary...");

      const updatedVariants: typeof formData.variants = [];

      for (const variant of formData.variants) {
        const uploadedImages: ImageItem[] = [];

        for (const img of variant.color.images) {
          if (img.file) {
            setBusyMessage(`Đang tải ảnh "${img.alt || 'ảnh'}" lên Cloudinary...`);
            const uploadRes = await uploadAdminProductImage(img.file);
            URL.revokeObjectURL(img.url);
            uploadedImages.push({
              id: img.id,
              url: uploadRes.url,
              alt: img.alt?.trim() || `${formData.name} - ${variant.color.name}`,
            });
          } else {
            uploadedImages.push(img);
          }
        }

        updatedVariants.push({
          ...variant,
          color: {
            ...variant.color,
            images: uploadedImages,
          },
        });
      }

      setBusyMessage("Đang lưu dữ liệu sản phẩm vào cơ sở dữ liệu...");

      const payload = {
        name: formData.name.trim(),
        slug: formData.slug.trim().toLowerCase(),
        categoryId: formData.categoryId,
        description: formData.description.trim(),
        isActive: formData.isActive,
        variants: updatedVariants.map((v) => {
          const optionsObj: Record<string, string> = {};
          v.options.forEach((opt) => {
            const k = opt.key.trim();
            const val = opt.value.trim();
            if (k) optionsObj[k] = val;
          });

          return {
            sku: v.sku.trim(),
            price: Number(v.price),
            stock: Number(v.stock),
            options: Object.keys(optionsObj).length > 0 ? optionsObj : undefined,
            color: {
              name: v.color.name.trim(),
              hex: v.color.hex.trim(),
              images: v.color.images.map((img) => ({
                url: img.url,
                alt: img.alt?.trim() || undefined,
              })),
            },
          };
        }),
      };

      await saveAction(payload);
      onSaveSuccess(isEditing ? "Đã cập nhật sản phẩm thành công." : "Đã tạo sản phẩm thành công.");
    } catch (cause) {
      setErrorMessage(cause instanceof Error ? cause.message : "Đã xảy ra lỗi khi lưu sản phẩm.");
      window.scrollTo({ top: 0, behavior: "smooth" });
    } finally {
      setBusyMessage("");
    }
  }

  const firstVariant = formData.variants[0];
  const firstPreviewImage = firstVariant?.color.images[0]?.url;
  const prices = formData.variants.map((v) => v.price).filter((p) => p > 0);
  const minPrice = prices.length ? Math.min(...prices) : 0;
  const maxPrice = prices.length ? Math.max(...prices) : 0;
  const selectedCat = categories.find((c) => c._id === formData.categoryId);

  return (
    <div className="w-full space-y-4">
      {/* Top Bar: Back button & Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#c3c4c7] pb-3">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onCancel}
            className="rounded-[3px] border border-[#8c8f94] bg-white px-2.5 py-1 text-[13px] text-[#2c3338] hover:border-[#2271b1] hover:text-[#2271b1] cursor-pointer"
          >
            ← Quay lại danh sách
          </button>
          <h1 className="text-[22px] font-normal text-[#1d2327]">
            {isEditing ? `Chỉnh sửa sản phẩm` : "Thêm sản phẩm mới"}
          </h1>
        </div>
        {isEditing && (
          <span className="font-mono text-xs text-[#646970] bg-[#f0f0f1] px-2 py-1 rounded">
            ID: {editingId}
          </span>
        )}
      </div>

      {/* Error / Alert notice */}
      {errorMessage && (
        <div className="border-l-4 border-[#d63638] bg-white p-4 text-[13px] text-[#1d2327] shadow-xs">
          <p className="font-semibold text-[#d63638]">Lỗi khi lưu sản phẩm:</p>
          <p className="mt-0.5">{errorMessage}</p>
        </div>
      )}

      {/* Loading Overlay / Progress status */}
      {busyMessage && (
        <div className="border-l-4 border-[#2271b1] bg-white p-4 text-[13px] text-[#1d2327] shadow-xs animate-pulse flex items-center gap-3">
          <div className="size-4 border-2 border-[#2271b1] border-t-transparent rounded-full animate-spin" />
          <span>{busyMessage}</span>
        </div>
      )}

      {/* Main 2-column layout (70% / 30%) */}
      <div className="grid gap-5 lg:grid-cols-12">
        {/* Left Column (8 cols): Main Product Content */}
        <div className="lg:col-span-8 space-y-5">
          {/* Box 1: Core Product Info */}
          <div className="border border-[#c3c4c7] bg-white p-4.5 space-y-3.5 shadow-xs">
            <div>
              <label className="block mb-1 font-semibold text-[13px] text-[#1d2327]">
                Tên sản phẩm <span className="text-[#d63638]">*</span>
              </label>
              <input
                type="text"
                value={formData.name}
                onChange={(e) => handleNameChange(e.target.value)}
                placeholder="VD: iPhone 17 Pro Max 256GB"
                className="h-10 w-full rounded-[2px] border border-[#8c8f94] px-3 text-[16px] font-medium outline-none focus:border-[#2271b1] focus:ring-1 focus:ring-[#2271b1]"
                required
              />
            </div>

            {/* Permalink bar */}
            <div className="flex flex-wrap items-center gap-1.5 text-[12px] text-[#50575e] bg-[#fbfbfb] p-2 border border-[#dcdcde] rounded-[2px]">
              <span className="font-medium text-[#1d2327]">Đường dẫn tĩnh (Slug):</span>
              <span>/products/</span>
              {isEditingSlug ? (
                <div className="flex items-center gap-1">
                  <input
                    type="text"
                    value={slugInputValue}
                    onChange={(e) => setSlugInputValue(e.target.value)}
                    className="h-6 rounded-[2px] border border-[#8c8f94] px-1.5 text-[12px] font-mono outline-none focus:border-[#2271b1]"
                  />
                  <button
                    type="button"
                    onClick={handleSaveSlug}
                    className="rounded-[2px] border border-[#2271b1] bg-[#2271b1] px-2 py-0.5 text-white hover:bg-[#135e96] cursor-pointer"
                  >
                    OK
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setSlugInputValue(formData.slug);
                      setIsEditingSlug(false);
                    }}
                    className="rounded-[2px] border border-[#8c8f94] px-2 py-0.5 hover:bg-[#f0f0f1] cursor-pointer"
                  >
                    Hủy
                  </button>
                </div>
              ) : (
                <div className="flex items-center gap-2">
                  <strong className="font-mono text-[#2271b1]">{formData.slug || "chua-tao-slug"}</strong>
                  <button
                    type="button"
                    onClick={() => {
                      setSlugInputValue(formData.slug);
                      setIsEditingSlug(true);
                    }}
                    className="rounded-[2px] border border-[#c3c4c7] bg-white px-2 py-0.5 text-[11px] text-[#2c3338] hover:border-[#2271b1] hover:text-[#2271b1] cursor-pointer"
                  >
                    Chỉnh sửa
                  </button>
                </div>
              )}
            </div>

            {/* Description */}
            <div>
              <label className="block mb-1 font-semibold text-[13px] text-[#1d2327]">
                Mô tả sản phẩm (tùy chọn)
              </label>
              <textarea
                value={formData.description}
                onChange={(e) => setFormData((prev) => ({ ...prev, description: e.target.value }))}
                placeholder="Nhập giới thiệu chi tiết, công nghệ nổi bật, thiết kế, thông số..."
                rows={5}
                className="w-full rounded-[2px] border border-[#8c8f94] p-3 text-[13px] leading-relaxed outline-none focus:border-[#2271b1] focus:ring-1 focus:ring-[#2271b1]"
              />
            </div>
          </div>

          {/* Box 2: WooCommerce Variable Product Accordion */}
          <VariantAccordion
            variants={formData.variants}
            productName={formData.name}
            onUpdateVariants={(variants) => setFormData((prev) => ({ ...prev, variants }))}
          />
        </div>

        {/* Right Sidebar (4 cols): Meta-Boxes */}
        <div className="lg:col-span-4 space-y-5">
          {/* Meta-Box 1: Đăng bài (Publish Box) */}
          <div className="border border-[#c3c4c7] bg-white shadow-xs">
            <div className="border-b border-[#dcdcde] px-4 py-3 font-semibold text-[13px] text-[#1d2327]">
              Đăng sản phẩm
            </div>
            <div className="p-4 space-y-3.5 text-[13px]">
              {/* Active Toggle */}
              <label className="flex items-start gap-2.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={formData.isActive}
                  onChange={(e) => setFormData((prev) => ({ ...prev, isActive: e.target.checked }))}
                  className="size-4 mt-0.5 rounded-[2px] border-[#8c8f94] text-[#2271b1] focus:ring-[#2271b1] cursor-pointer"
                />
                <div>
                  <div className="font-semibold text-[#1d2327]">Hiển thị công khai</div>
                  <div className="text-[12px] text-[#50575e]">
                    {formData.isActive
                      ? "Sản phẩm được kích hoạt và xuất hiện trên cửa hàng."
                      : "Sản phẩm ở trạng thái Ẩn / Bản nháp."}
                  </div>
                </div>
              </label>

              {/* Timestamp info if editing */}
              {isEditing && (
                <div className="pt-2 border-t border-[#f0f0f1] text-[11.5px] text-[#646970] space-y-1">
                  {createdAt && <div>Ngày tạo: {new Date(createdAt).toLocaleString("vi-VN")}</div>}
                  {updatedAt && (
                    <div>Cập nhật gần nhất: {new Date(updatedAt).toLocaleString("vi-VN")}</div>
                  )}
                </div>
              )}
            </div>

            {/* Bottom Actions Bar */}
            <div className="flex items-center justify-between border-t border-[#dcdcde] bg-[#f6f7f7] px-4 py-3">
              <button
                type="button"
                onClick={onCancel}
                disabled={Boolean(busyMessage)}
                className="text-[12.5px] text-[#b32d2e] hover:underline cursor-pointer disabled:cursor-not-allowed disabled:opacity-50"
              >
                Hủy bỏ
              </button>
              <button
                type="button"
                onClick={handleSubmit}
                disabled={Boolean(busyMessage)}
                className="rounded-[3px] border border-[#2271b1] bg-[#2271b1] px-4 py-1.5 text-[13px] font-medium text-white hover:border-[#135e96] hover:bg-[#135e96] cursor-pointer disabled:cursor-not-allowed disabled:opacity-50"
              >
                {busyMessage
                  ? "Đang lưu…"
                  : isEditing
                    ? "Cập nhật sản phẩm"
                    : "Đăng sản phẩm"}
              </button>
            </div>
          </div>

          {/* Meta-Box 2: Category Tree */}
          <CategoryTree
            categories={categories}
            selectedCategoryId={formData.categoryId}
            onSelectCategory={(id) => setFormData((prev) => ({ ...prev, categoryId: id }))}
          />

          {/* Meta-Box 3: Live Preview Card */}
          <div className="border border-[#c3c4c7] bg-white shadow-xs">
            <div className="border-b border-[#dcdcde] px-4 py-2.5 font-semibold text-[13px] text-[#1d2327]">
              Xem trước thẻ sản phẩm
            </div>
            <div className="p-4">
              <div className="border border-[#eeede7] rounded-[2px] bg-white overflow-hidden shadow-xs">
                <div className="relative aspect-video w-full bg-[#e9ebdf] flex items-center justify-center overflow-hidden">
                  {firstPreviewImage ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={firstPreviewImage}
                      alt="Preview"
                      className="size-full object-cover"
                    />
                  ) : (
                    <span className="text-xs text-[#70766a]">Chưa có ảnh bìa</span>
                  )}
                </div>
                <div className="p-3 space-y-1.5">
                  <div className="text-[10px] uppercase font-bold text-[#858980]">
                    {selectedCat ? selectedCat.name : "Chưa chọn danh mục"}
                  </div>
                  <div className="font-semibold text-[14px] text-[#20241f] truncate">
                    {formData.name || "Tên sản phẩm"}
                  </div>
                  {/* Color dots preview */}
                  <div className="flex items-center gap-1.5 py-1">
                    {formData.variants.map((v, i) => (
                      <span
                        key={i}
                        className="size-3.5 rounded-full border border-black/10 inline-block shadow-xs"
                        style={{ backgroundColor: v.color.hex || "#e3e4e5" }}
                        title={v.color.name || "Màu sắc"}
                      />
                    ))}
                  </div>
                  <div className="text-[13px] font-bold text-[#1d2327]">
                    {minPrice > 0 ? (
                      minPrice === maxPrice ? (
                        formatVND(minPrice)
                      ) : (
                        `${formatVND(minPrice)} – ${formatVND(maxPrice)}`
                      )
                    ) : (
                      "0 ₫"
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
