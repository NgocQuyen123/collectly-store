"use client";

import { useState } from "react";
import type { Brand } from "@/features/products/types";
import { errorText } from "@/lib/api";
import { slugify } from "../../products/product-form-model";
import { createBrand, updateBrand, uploadBrandLogo, type BrandInput } from "../api";

/** Form thương hiệu: slug tự sinh theo tên (cho đến khi sửa tay), tải logo rồi lưu. */
export function useBrandForm(brand: Brand | null, onSaved: (message: string) => void) {
  const [values, setValues] = useState<BrandInput>({
    name: brand?.name ?? "",
    slug: brand?.slug ?? "",
    logo: brand?.logo ?? "",
    description: brand?.description ?? "",
  });
  const [slugTouched, setSlugTouched] = useState(Boolean(brand));
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");

  const setName = (name: string) => setValues((current) => ({ ...current, name, slug: slugTouched ? current.slug : slugify(name) }));
  const setSlug = (slug: string) => {
    setSlugTouched(true);
    setValues((current) => ({ ...current, slug }));
  };
  const patch = (change: Partial<BrandInput>) => setValues((current) => ({ ...current, ...change }));

  async function uploadLogo(file: File) {
    setBusy("Đang tải logo…");
    setError("");
    try {
      const uploaded = await uploadBrandLogo(file);
      patch({ logo: uploaded.url });
    } catch (cause) {
      setError(errorText(cause, "Không thể tải logo."));
    } finally {
      setBusy("");
    }
  }

  async function submit() {
    if (!values.name.trim()) return setError("Vui lòng nhập tên thương hiệu.");
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(values.slug)) return setError("Slug chỉ gồm chữ thường, số và dấu gạch ngang.");
    setBusy("Đang lưu…");
    setError("");
    const input = {
      name: values.name.trim(),
      slug: values.slug,
      logo: values.logo?.trim() || undefined,
      description: values.description?.trim() || undefined,
    };
    try {
      if (brand) await updateBrand(brand._id, input);
      else await createBrand(input);
      onSaved(brand ? "Đã cập nhật thương hiệu." : "Đã thêm thương hiệu.");
    } catch (cause) {
      setError(errorText(cause, "Không thể lưu thương hiệu."));
    } finally {
      setBusy("");
    }
  }

  return { values, setName, setSlug, patch, uploadLogo, submit, busy, error };
}
