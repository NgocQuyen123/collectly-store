"use client";

import { useEffect, useRef, useState } from "react";
import type { Category } from "@/features/categories/types";
import { uploadAdminProductImage, type CreateProductPayload } from "../api";
import { createEmptyProductForm, revokeLocalImages, slugify, toProductPayload } from "../product-form-model";
import { validateProductForm } from "../product-form-validation";
import type { ImageItem, ProductFormState, VariantFormItem } from "../types";

type UseProductFormOptions = {
  initialData?: ProductFormState;
  isEditing: boolean;
  categories: Category[];
  saveAction: (payload: CreateProductPayload) => Promise<unknown>;
  onSaveSuccess: (notice: string) => void;
};

const scrollToTop = () => window.scrollTo({ top: 0, behavior: "smooth" });

/** State + nghiệp vụ của form sản phẩm: slug tự sinh, validate, upload ảnh rồi lưu. */
export function useProductForm({
  initialData,
  isEditing,
  categories,
  saveAction,
  onSaveSuccess,
}: UseProductFormOptions) {
  const [form, setForm] = useState<ProductFormState>(() => initialData ?? createEmptyProductForm());
  const [slugManuallyEdited, setSlugManuallyEdited] = useState(isEditing);
  const [busyMessage, setBusyMessage] = useState("");
  const [errorMessage, setErrorMessage] = useState("");

  // Thu hồi URL blob còn lại khi rời form. Ref giữ bản form mới nhất để cleanup không bị "đóng băng".
  const formRef = useRef(form);
  useEffect(() => {
    formRef.current = form;
  }, [form]);
  useEffect(
    () => () => {
      const latest = formRef.current;
      latest.variants.forEach((variant) => revokeLocalImages(variant.color.images));
      if (latest.coverImage) revokeLocalImages([latest.coverImage]);
    },
    [],
  );

  const update = <K extends keyof ProductFormState>(field: K, value: ProductFormState[K]) =>
    setForm((prev) => ({ ...prev, [field]: value }));

  const patch = (change: Partial<ProductFormState>) => setForm((prev) => ({ ...prev, ...change }));

  function setName(name: string) {
    setForm((prev) => ({ ...prev, name, slug: slugManuallyEdited ? prev.slug : slugify(name) }));
  }

  /** Chọn/bỏ ảnh bìa; thu hồi URL blob của ảnh bìa cũ chưa upload. */
  function setCoverImage(coverImage: ImageItem | null) {
    setForm((prev) => {
      if (prev.coverImage) revokeLocalImages([prev.coverImage]);
      return { ...prev, coverImage };
    });
  }

  /** Upload ảnh bìa nếu là ảnh mới chọn; trả về ảnh bìa chỉ còn URL thật. */
  async function uploadPendingCover(cover: ImageItem | null): Promise<ImageItem | null> {
    if (!cover?.file) return cover;
    setBusyMessage("Đang tải ảnh bìa lên Cloudinary...");
    const uploaded = await uploadAdminProductImage(cover.file);
    URL.revokeObjectURL(cover.url);
    return { id: cover.id, url: uploaded.url };
  }

  function commitSlug(slug: string) {
    update("slug", slug);
    setSlugManuallyEdited(true);
  }

  /** Upload các ảnh mới (blob) lên Cloudinary, trả về danh sách biến thể chỉ còn URL thật. */
  async function uploadPendingImages(variants: VariantFormItem[]): Promise<VariantFormItem[]> {
    const result: VariantFormItem[] = [];
    for (const variant of variants) {
      const images: ImageItem[] = [];
      for (const image of variant.color.images) {
        if (!image.file) {
          images.push(image);
          continue;
        }
        setBusyMessage(`Đang tải ảnh "${image.alt || "ảnh"}" lên Cloudinary...`);
        const uploaded = await uploadAdminProductImage(image.file);
        URL.revokeObjectURL(image.url);
        images.push({
          id: image.id,
          url: uploaded.url,
          alt: image.alt?.trim() || `${form.name} - ${variant.color.name}`,
        });
      }
      result.push({ ...variant, color: { ...variant.color, images } });
    }
    return result;
  }

  async function submit() {
    setErrorMessage("");
    const validationError = validateProductForm(form, categories);
    if (validationError) {
      setErrorMessage(validationError);
      scrollToTop();
      return;
    }

    try {
      setBusyMessage("Đang kiểm tra và tải ảnh lên Cloudinary...");
      const coverImage = await uploadPendingCover(form.coverImage);
      const variants = await uploadPendingImages(form.variants);
      setBusyMessage("Đang lưu dữ liệu sản phẩm vào cơ sở dữ liệu...");
      await saveAction(toProductPayload({ ...form, coverImage, variants }));
      onSaveSuccess(isEditing ? "Đã cập nhật sản phẩm thành công." : "Đã tạo sản phẩm thành công.");
    } catch (cause) {
      setErrorMessage(cause instanceof Error ? cause.message : "Đã xảy ra lỗi khi lưu sản phẩm.");
      scrollToTop();
    } finally {
      setBusyMessage("");
    }
  }

  return { form, update, patch, setName, commitSlug, setCoverImage, busyMessage, errorMessage, submit };
}
