"use client";

import { useState } from "react";
import { slugify } from "../product-form-model";

/** Trạng thái ô sửa slug inline (mở/đóng, giá trị nháp). */
export function useSlugEditor(currentSlug: string, fallbackName: string, onCommit: (slug: string) => void) {
  const [isEditing, setIsEditing] = useState(false);
  const [draft, setDraft] = useState(currentSlug);

  return {
    isEditing,
    draft,
    setDraft,
    start() {
      setDraft(currentSlug);
      setIsEditing(true);
    },
    cancel() {
      setDraft(currentSlug);
      setIsEditing(false);
    },
    save() {
      const clean = slugify(draft || fallbackName);
      setDraft(clean);
      setIsEditing(false);
      onCommit(clean);
    },
  };
}
