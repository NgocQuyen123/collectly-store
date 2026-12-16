"use client";

import { useState } from "react";
import { errorText } from "@/lib/api";
import { saveReview } from "../api";
import type { Review } from "../types";

/** Form viết / sửa đánh giá. */
export function useReviewForm(productId: string, existing: Review | null, onSaved: () => void) {
  const [rating, setRating] = useState(existing?.rating ?? 0);
  const [content, setContent] = useState(existing?.content ?? "");
  const [images, setImages] = useState<string[]>(existing?.images ?? []);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const submit = async () => {
    if (!rating) {
      setError("Vui lòng chọn số sao.");
      return;
    }
    setSaving(true);
    setError("");
    try {
      await saveReview({ productId, rating, content: content.trim() || undefined, images });
      onSaved();
    } catch (cause) {
      setError(errorText(cause, "Không gửi được đánh giá."));
    } finally {
      setSaving(false);
    }
  };

  return { rating, setRating, content, setContent, images, setImages, error, saving, submit };
}
