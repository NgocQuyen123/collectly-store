"use client";

import { useState } from "react";
import { errorText } from "@/lib/api";
import { uploadMedia } from "../../media/api";
import { emptyCardDraft, newCardKey, validateCard, type CardDraft, type ShelfItem } from "../store-shelf-model";

type Editing = { key: string; isNew: boolean; draft: CardDraft; /** Vị trí hiển thị, từ 1. */ position: number };

/**
 * Soạn một thẻ quảng bá: mở thẻ mới / thẻ có sẵn, sửa nội dung, tải ảnh, chọn vị trí.
 * Lưu xong gọi `onPlace(item, position)` với vị trí tính từ 0.
 */
export function useShelfCardEditor(onPlace: (item: ShelfItem, position: number) => void) {
  const [editing, setEditing] = useState<Editing | null>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");

  function open(items: ShelfItem[], key?: string) {
    const index = key ? items.findIndex((item) => item.key === key) : -1;
    const current = index >= 0 ? items[index] : null;
    setError("");
    setEditing(
      current?.kind === "card"
        ? { key: current.key, isNew: false, draft: current.card, position: index + 1 }
        : { key: newCardKey(), isNew: true, draft: emptyCardDraft(), position: items.length + 1 },
    );
  }

  const close = () => setEditing(null);

  const patch = (change: Partial<CardDraft>) =>
    setEditing((current) => (current ? { ...current, draft: { ...current.draft, ...change } } : current));

  const setPosition = (position: number) => setEditing((current) => (current ? { ...current, position } : current));

  async function upload(file: File) {
    setUploading(true);
    setError("");
    try {
      const { url } = await uploadMedia(file);
      patch({ image: url });
    } catch (cause) {
      setError(errorText(cause, "Không thể tải ảnh."));
    } finally {
      setUploading(false);
    }
  }

  function save() {
    if (!editing) return;
    const problem = validateCard(editing.draft);
    if (problem) return setError(problem);
    onPlace({ kind: "card", key: editing.key, card: editing.draft }, editing.position - 1);
    setEditing(null);
  }

  return { editing, open, close, patch, setPosition, upload, uploading, error, save };
}
