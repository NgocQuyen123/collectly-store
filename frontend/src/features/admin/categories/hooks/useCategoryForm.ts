"use client";

import { useState, type FormEvent } from "react";
import type { Category } from "@/features/categories/types";
import { createAdminCategory, updateAdminCategory, uploadAdminCategoryImage } from "../api";
import { useCategoryImage } from "./useCategoryImage";

/** Gửi form danh mục: upload file ảnh (nếu có) rồi tạo / cập nhật. */
export function useCategoryForm(category: Category | undefined, onSaveSuccess: (notice: string) => void) {
  const image = useCategoryImage(category?.image ?? "");
  const [busyMessage, setBusyMessage] = useState("");
  const [error, setError] = useState("");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busyMessage) return;
    const data = new FormData(event.currentTarget);
    setError("");
    try {
      let imageUrl = image.url.trim();
      if (image.file) {
        setBusyMessage("Đang tải ảnh lên Cloudinary…");
        imageUrl = (await uploadAdminCategoryImage(image.file)).url;
        image.setUrl(imageUrl);
        image.clearFile();
      }
      setBusyMessage("Đang lưu danh mục…");
      const payload = {
        name: String(data.get("name") ?? "").trim(),
        slug: String(data.get("slug") ?? "").trim(),
        image: imageUrl,
        order: Number(data.get("order") || 0),
        parentId: String(data.get("parentId") ?? "") || null,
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

  return { image, busyMessage, error, handleSubmit };
}
