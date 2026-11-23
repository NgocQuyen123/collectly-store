"use client";

import type { ChangeEvent } from "react";
import type { ImageItem, VariantFormItem } from "./types";
import { formatVND, STANDARD_OPTIONS } from "./types";

interface VariantAccordionProps {
  variants: VariantFormItem[];
  productName: string;
  onUpdateVariants: (variants: VariantFormItem[]) => void;
}

export function VariantAccordion({
  variants,
  productName,
  onUpdateVariants,
}: VariantAccordionProps) {
  function handleAddVariant() {
    const newVariant: VariantFormItem = {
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
    };
    onUpdateVariants([...variants, newVariant]);
  }

  function handleDuplicateVariant(index: number) {
    const target = variants[index];
    const duplicated: VariantFormItem = {
      ...target,
      id: Math.random().toString(36).slice(2),
      sku: target.sku ? `${target.sku}-COPY` : "",
      options: target.options.map((opt) => ({ ...opt })),
      color: {
        ...target.color,
        images: target.color.images.map((img) => ({
          ...img,
          id: Math.random().toString(36).slice(2),
        })),
      },
      isExpanded: true,
    };

    const nextVariants = [...variants];
    nextVariants.splice(index + 1, 0, duplicated);
    onUpdateVariants(nextVariants);
  }

  function handleRemoveVariant(index: number) {
    if (variants.length <= 1) {
      alert("Sản phẩm cần có ít nhất 1 biến thể.");
      return;
    }
    const target = variants[index];
    target.color.images.forEach((img) => {
      if (img.file) {
        URL.revokeObjectURL(img.url);
      }
    });

    onUpdateVariants(variants.filter((_, i) => i !== index));
  }

  function handleToggleExpand(index: number) {
    onUpdateVariants(
      variants.map((v, i) => (i === index ? { ...v, isExpanded: !v.isExpanded } : v)),
    );
  }

  function handleFieldChange<K extends keyof VariantFormItem>(
    index: number,
    field: K,
    value: VariantFormItem[K],
  ) {
    onUpdateVariants(
      variants.map((v, i) => (i === index ? { ...v, [field]: value } : v)),
    );
  }

  function handleColorChange(index: number, patch: Partial<VariantFormItem["color"]>) {
    onUpdateVariants(
      variants.map((v, i) =>
        i === index
          ? {
              ...v,
              color: { ...v.color, ...patch },
            }
          : v,
      ),
    );
  }

  function handleAddOption(variantIndex: number) {
    const target = variants[variantIndex];
    // Pick the first available key that hasn't been chosen yet
    const usedKeys = new Set(target.options.map((o) => o.key));
    const firstAvailable = STANDARD_OPTIONS.find((opt) => !usedKeys.has(opt.key));

    const newKey = firstAvailable ? firstAvailable.key : "";
    const defaultValue = firstAvailable ? firstAvailable.presets[0] || "" : "";

    handleFieldChange(variantIndex, "options", [
      ...target.options,
      { key: newKey, value: defaultValue },
    ]);
  }

  function handleUpdateOptionKey(
    variantIndex: number,
    optIndex: number,
    newKey: string,
  ) {
    const target = variants[variantIndex];
    const def = STANDARD_OPTIONS.find((o) => o.key === newKey);
    const newOptions = target.options.map((opt, i) =>
      i === optIndex
        ? {
            key: newKey,
            value: def?.presets[0] || "",
          }
        : opt,
    );
    handleFieldChange(variantIndex, "options", newOptions);
  }

  function handleUpdateOptionValue(
    variantIndex: number,
    optIndex: number,
    value: string,
  ) {
    const target = variants[variantIndex];
    const newOptions = target.options.map((opt, i) =>
      i === optIndex ? { ...opt, value } : opt,
    );
    handleFieldChange(variantIndex, "options", newOptions);
  }

  function handleRemoveOption(variantIndex: number, optIndex: number) {
    const target = variants[variantIndex];
    handleFieldChange(
      variantIndex,
      "options",
      target.options.filter((_, i) => i !== optIndex),
    );
  }

  function handleSelectImages(variantIndex: number, e: ChangeEvent<HTMLInputElement>) {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    const variant = variants[variantIndex];
    const colorName = variant.color.name.trim();
    const defaultAlt = `${productName.trim() || "Sản phẩm"} - ${colorName || "Màu sắc"}`;

    const newImages: ImageItem[] = Array.from(files).map((file) => ({
      id: Math.random().toString(36).slice(2),
      url: URL.createObjectURL(file),
      alt: defaultAlt,
      file,
    }));

    handleColorChange(variantIndex, {
      images: [...variant.color.images, ...newImages],
    });

    e.target.value = "";
  }

  function handleRemoveImage(variantIndex: number, imageIndex: number) {
    const variant = variants[variantIndex];
    const targetImg = variant.color.images[imageIndex];
    if (targetImg.file) {
      URL.revokeObjectURL(targetImg.url);
    }
    handleColorChange(variantIndex, {
      images: variant.color.images.filter((_, i) => i !== imageIndex),
    });
  }

  function handleUpdateImageAlt(variantIndex: number, imageIndex: number, alt: string) {
    const variant = variants[variantIndex];
    handleColorChange(variantIndex, {
      images: variant.color.images.map((img, i) =>
        i === imageIndex ? { ...img, alt } : img,
      ),
    });
  }

  return (
    <div className="border border-[#c3c4c7] bg-white">
      <div className="flex flex-wrap items-center justify-between border-b border-[#dcdcde] px-4 py-3">
        <div className="flex items-center gap-2">
          <span className="font-semibold text-[14px] text-[#1d2327]">
            Dữ liệu sản phẩm — Các biến thể
          </span>
          <span className="rounded-full bg-[#f0f0f1] px-2 py-0.5 text-[11px] font-medium text-[#50575e]">
            {variants.length} phiên bản
          </span>
        </div>
        <button
          type="button"
          onClick={handleAddVariant}
          className="inline-flex items-center gap-1.5 rounded-[3px] border border-[#2271b1] bg-white px-3 py-1 text-[12.5px] font-medium text-[#2271b1] hover:bg-[#f0f6fc] cursor-pointer"
        >
          <span>+</span>
          <span>Thêm biến thể</span>
        </button>
      </div>

      <div className="p-4 space-y-3">
        {variants.map((variant, index) => {
          const isExpanded = variant.isExpanded ?? true;
          const firstImage = variant.color.images[0]?.url;

          // Keys already used by other options in this variant
          const usedKeys = new Set(variant.options.map((o) => o.key));

          return (
            <div
              key={variant.id}
              className="rounded-[2px] border border-[#dcdcde] bg-white transition-all shadow-xs"
            >
              {/* Accordion Header */}
              <div
                className="flex cursor-pointer items-center justify-between gap-3 bg-[#f6f7f7] px-4 py-2.5 text-[13px] hover:bg-[#f0f0f1] select-none"
                onClick={() => handleToggleExpand(index)}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className="font-mono text-xs text-[#8c8f94]">#{index + 1}</span>
                  {/* Thumbnail / Color preview */}
                  <div className="relative size-6 shrink-0 rounded-full border border-[#c3c4c7] overflow-hidden">
                    {firstImage ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={firstImage}
                        alt="Preview"
                        className="size-full object-cover"
                      />
                    ) : (
                      <div
                        className="size-full"
                        style={{ backgroundColor: variant.color.hex || "#e3e4e5" }}
                      />
                    )}
                  </div>
                  <div className="min-w-0 flex items-center gap-2 truncate">
                    <span className="font-semibold text-[#1d2327] truncate">
                      {variant.color.name || "Chưa đặt màu"}
                    </span>
                    <span className="text-[#8c8f94]">•</span>
                    <span className="font-mono text-xs text-[#50575e] truncate">
                      {variant.sku || "Mã SKU trống"}
                    </span>
                    <span className="text-[#8c8f94]">•</span>
                    <span className="text-[#2271b1] font-medium">
                      {formatVND(variant.price || 0)}
                    </span>
                    <span className="text-[#8c8f94] text-xs">
                      (Kho: {variant.stock || 0})
                    </span>
                  </div>
                </div>

                <div
                  className="flex items-center gap-2 shrink-0"
                  onClick={(e) => e.stopPropagation()}
                >
                  <button
                    type="button"
                    onClick={() => handleDuplicateVariant(index)}
                    className="text-[12px] text-[#2271b1] hover:underline cursor-pointer"
                    title="Nhân bản biến thể này"
                  >
                    Nhân bản
                  </button>
                  <span className="text-[#dcdcde]">|</span>
                  <button
                    type="button"
                    onClick={() => handleRemoveVariant(index)}
                    className="text-[12px] text-[#b32d2e] hover:underline cursor-pointer"
                    title="Xóa biến thể này"
                  >
                    Xóa
                  </button>
                  <button
                    type="button"
                    onClick={() => handleToggleExpand(index)}
                    className="p-1 text-[#646970] hover:text-[#1d2327] cursor-pointer"
                  >
                    <svg
                      className={`size-4 transition-transform ${isExpanded ? "rotate-180" : ""}`}
                      viewBox="0 0 20 20"
                      fill="currentColor"
                    >
                      <path
                        fillRule="evenodd"
                        d="M5.23 7.21a.75.75 0 011.06.02L10 11.168l3.71-3.938a.75.75 0 111.08 1.04l-4.25 4.5a.75.75 0 01-1.08 0l-4.25-4.5a.75.75 0 01.02-1.06z"
                        clipRule="evenodd"
                      />
                    </svg>
                  </button>
                </div>
              </div>

              {/* Accordion Body */}
              {isExpanded && (
                <div className="p-4 space-y-4 border-t border-[#dcdcde] bg-white text-[13px]">
                  {/* Row 1: SKU, Price, Stock */}
                  <div className="grid gap-3 sm:grid-cols-3">
                    <div>
                      <label className="block mb-1 text-[12px] font-medium text-[#1d2327]">
                        Mã SKU <span className="text-[#d63638]">*</span>
                      </label>
                      <input
                        type="text"
                        value={variant.sku}
                        onChange={(e) => handleFieldChange(index, "sku", e.target.value.trim().toUpperCase())}
                        placeholder="VD: IPHONE17-256-DES"
                        required
                        className="h-8.5 w-full rounded-[2px] border border-[#8c8f94] px-2.5 text-[13px] outline-none focus:border-[#2271b1] focus:ring-1 focus:ring-[#2271b1]"
                      />
                    </div>
                    <div>
                      <label className="block mb-1 text-[12px] font-medium text-[#1d2327]">
                        Giá bán (VNĐ) <span className="text-[#d63638]">*</span>
                      </label>
                      <input
                        type="number"
                        min="0"
                        step="1000"
                        value={variant.price || ""}
                        onChange={(e) => handleFieldChange(index, "price", Math.max(0, Number(e.target.value)))}
                        placeholder="32990000"
                        required
                        className="h-8.5 w-full rounded-[2px] border border-[#8c8f94] px-2.5 text-[13px] outline-none focus:border-[#2271b1] focus:ring-1 focus:ring-[#2271b1]"
                      />
                    </div>
                    <div>
                      <label className="block mb-1 text-[12px] font-medium text-[#1d2327]">
                        Số lượng tồn kho <span className="text-[#d63638]">*</span>
                      </label>
                      <input
                        type="number"
                        min="0"
                        value={variant.stock ?? 0}
                        onChange={(e) => handleFieldChange(index, "stock", Math.max(0, Number(e.target.value)))}
                        placeholder="20"
                        required
                        className="h-8.5 w-full rounded-[2px] border border-[#8c8f94] px-2.5 text-[13px] outline-none focus:border-[#2271b1] focus:ring-1 focus:ring-[#2271b1]"
                      />
                    </div>
                  </div>

                  {/* Row 2: Color info & Custom Options */}
                  <div className="grid gap-4 lg:grid-cols-2 pt-2 border-t border-[#f0f0f1]">
                    {/* Cụm màu sắc */}
                    <div className="space-y-3">
                      <div className="font-semibold text-xs text-[#2c3338] uppercase tracking-wide">
                        Màu sắc phiên bản <span className="text-[#d63638]">*</span>
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <label className="block mb-1 text-[11px] text-[#50575e]">
                            Tên màu hiển thị
                          </label>
                          <input
                            type="text"
                            value={variant.color.name}
                            onChange={(e) => handleColorChange(index, { name: e.target.value })}
                            placeholder="VD: Titan Sa Mạc"
                            required
                            className="h-8.5 w-full rounded-[2px] border border-[#8c8f94] px-2 text-[13px] outline-none focus:border-[#2271b1]"
                          />
                        </div>
                        <div>
                          <label className="block mb-1 text-[11px] text-[#50575e]">
                            Mã màu Hex
                          </label>
                          <div className="flex items-center gap-1.5">
                            <input
                              type="color"
                              value={
                                /^#[0-9a-fA-F]{6}$/.test(variant.color.hex)
                                  ? variant.color.hex
                                  : "#000000"
                              }
                              onChange={(e) => handleColorChange(index, { hex: e.target.value })}
                              className="size-8.5 cursor-pointer rounded-[2px] border border-[#8c8f94] p-0.5 bg-white"
                            />
                            <input
                              type="text"
                              maxLength={7}
                              value={variant.color.hex}
                              onChange={(e) => {
                                let val = e.target.value.trim();
                                if (!val.startsWith("#") && val.length > 0) val = `#${val}`;
                                handleColorChange(index, { hex: val });
                              }}
                              placeholder="#e3e4e5"
                              required
                              className="h-8.5 w-full font-mono rounded-[2px] border border-[#8c8f94] px-2 text-[13px] uppercase outline-none focus:border-[#2271b1]"
                            />
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Cụm thông số kỹ thuật tùy chọn (options) - Chuẩn hóa Combobox */}
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="font-semibold text-xs text-[#2c3338] uppercase tracking-wide">
                          Thông số cấu hình (chuẩn hóa)
                        </span>
                        <button
                          type="button"
                          onClick={() => handleAddOption(index)}
                          disabled={variant.options.length >= STANDARD_OPTIONS.length}
                          className="text-[11.5px] text-[#2271b1] hover:underline cursor-pointer disabled:cursor-not-allowed disabled:opacity-50"
                        >
                          + Thêm thông số
                        </button>
                      </div>

                      {variant.options.length === 0 ? (
                        <p className="text-[12px] italic text-[#8c8f94]">
                          Chưa có thông số (VD: RAM: 16GB, Dung lượng: 512GB). Bấm &quot;+ Thêm thông số&quot; để chọn.
                        </p>
                      ) : (
                        <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                          {variant.options.map((opt, optIdx) => {
                            const currentDef = STANDARD_OPTIONS.find((s) => s.key === opt.key);
                            const datalistId = `datalist-${variant.id}-${optIdx}-${opt.key}`;

                            return (
                              <div key={optIdx} className="flex items-center gap-1.5">
                                {/* Key Combobox / Select */}
                                <select
                                  value={opt.key}
                                  onChange={(e) =>
                                    handleUpdateOptionKey(index, optIdx, e.target.value)
                                  }
                                  className="h-8 w-5/12 rounded-[2px] border border-[#8c8f94] bg-white px-2 text-[12px] text-[#2c3338] outline-none focus:border-[#2271b1] cursor-pointer"
                                >
                                  {STANDARD_OPTIONS.map((item) => {
                                    // Disable key if already selected by another option in this variant
                                    const isAlreadyUsed =
                                      usedKeys.has(item.key) && opt.key !== item.key;
                                    return (
                                      <option
                                        key={item.key}
                                        value={item.key}
                                        disabled={isAlreadyUsed}
                                      >
                                        {item.label} {isAlreadyUsed ? "(đã chọn)" : ""}
                                      </option>
                                    );
                                  })}
                                  {/* If legacy key is not in STANDARD_OPTIONS */}
                                  {opt.key && !currentDef && (
                                    <option value={opt.key}>{opt.key}</option>
                                  )}
                                </select>

                                {/* Value Combobox with preset suggestions */}
                                <div className="relative w-7/12 flex items-center">
                                  <input
                                    type="text"
                                    list={datalistId}
                                    value={opt.value}
                                    onChange={(e) =>
                                      handleUpdateOptionValue(index, optIdx, e.target.value)
                                    }
                                    placeholder={
                                      currentDef?.presets[0]
                                        ? `Gợi ý: ${currentDef.presets[0]}`
                                        : "Nhập giá trị..."
                                    }
                                    className="h-8 w-full rounded-[2px] border border-[#8c8f94] px-2 text-[12px] text-[#1d2327] outline-none focus:border-[#2271b1]"
                                  />
                                  {currentDef?.presets && (
                                    <datalist id={datalistId}>
                                      {currentDef.presets.map((preset) => (
                                        <option key={preset} value={preset} />
                                      ))}
                                    </datalist>
                                  )}
                                </div>

                                {/* Remove Option Button */}
                                <button
                                  type="button"
                                  onClick={() => handleRemoveOption(index, optIdx)}
                                  className="size-8 shrink-0 text-[#b32d2e] hover:bg-[#fbefec] rounded-[2px] cursor-pointer flex items-center justify-center font-bold"
                                  title="Xóa thông số này"
                                >
                                  ×
                                </button>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Row 3: Thư viện ảnh của biến thể */}
                  <div className="pt-3 border-t border-[#f0f0f1] space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="font-semibold text-xs text-[#2c3338] uppercase tracking-wide">
                        Ảnh của màu này <span className="text-[#d63638]">* (tối thiểu 1 ảnh)</span>
                      </div>
                      <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-[2px] border border-[#2271b1] bg-white px-2.5 py-1 text-[12px] font-medium text-[#2271b1] hover:bg-[#f0f6fc]">
                        <span>Tải ảnh từ máy…</span>
                        <input
                          type="file"
                          multiple
                          accept="image/jpeg,image/png,image/webp"
                          onChange={(e) => handleSelectImages(index, e)}
                          className="hidden"
                        />
                      </label>
                    </div>

                    {variant.color.images.length === 0 ? (
                      <div className="rounded-[2px] border border-dashed border-[#c3c4c7] p-4 text-center text-[12px] text-[#50575e]">
                        Chưa có ảnh nào cho phiên bản màu này. Bấm &quot;Tải ảnh từ máy…&quot; để chọn ảnh.
                      </div>
                    ) : (
                      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3">
                        {variant.color.images.map((img, imgIdx) => (
                          <div
                            key={img.id}
                            className="relative rounded-[2px] border border-[#dcdcde] bg-[#fbfbfb] p-1.5 space-y-1.5 group"
                          >
                            <div className="relative aspect-square w-full rounded-[2px] bg-[#e5e5e7] overflow-hidden">
                              {/* eslint-disable-next-line @next/next/no-img-element */}
                              <img
                                src={img.url}
                                alt={img.alt || "Thumbnail"}
                                className="size-full object-cover"
                              />
                              <button
                                type="button"
                                onClick={() => handleRemoveImage(index, imgIdx)}
                                className="absolute top-1 right-1 size-5 rounded-full bg-[#1d1d1d]/80 text-white text-xs hover:bg-[#d63638] flex items-center justify-center transition-colors cursor-pointer"
                                title="Xóa ảnh này"
                              >
                                ×
                              </button>
                              {img.file ? (
                                <span className="absolute bottom-1 left-1 rounded bg-[#2271b1] px-1 py-0.5 text-[9px] font-medium text-white">
                                  Chưa lưu
                                </span>
                              ) : (
                                <span className="absolute bottom-1 left-1 rounded bg-[#00a32a] px-1 py-0.5 text-[9px] font-medium text-white">
                                  Cloudinary
                                </span>
                              )}
                            </div>
                            <input
                              type="text"
                              value={img.alt ?? ""}
                              onChange={(e) => handleUpdateImageAlt(index, imgIdx, e.target.value)}
                              placeholder="Mô tả alt..."
                              className="h-6 w-full rounded-[2px] border border-[#dcdcde] px-1.5 text-[11px] outline-none focus:border-[#2271b1]"
                              title="Chữ mô tả ảnh (Alt)"
                            />
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
