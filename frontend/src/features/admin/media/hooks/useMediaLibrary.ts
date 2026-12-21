"use client";

import { useEffect, useState } from "react";
import { errorText } from "@/lib/api";
import { deleteMedia, listMedia, uploadMedia } from "../api";
import type { MediaFolder, MediaItem } from "../types";

type Loaded = { key: string; items: MediaItem[]; total: number; nextCursor?: string; error?: string };

/**
 * Dữ liệu thư viện ảnh: lọc theo thư mục, "Tải thêm" theo cursor, tải lên nhiều ảnh, xoá, chọn một ảnh.
 * Ảnh vừa tải lên được chèn ngay đầu danh sách (Search API của Cloudinary cần vài giây mới thấy ảnh mới).
 */
export function useMediaLibrary() {
  const [folder, setFolder] = useState<MediaFolder>("");
  const [reloadToken, setReloadToken] = useState(0);
  const [loaded, setLoaded] = useState<Loaded>({ key: "", items: [], total: 0 });
  const [selected, setSelected] = useState<MediaItem | null>(null);
  const [busy, setBusy] = useState<"" | "more" | "upload" | "delete">("");
  const [error, setError] = useState("");
  const key = `${folder}#${reloadToken}`;

  useEffect(() => {
    let active = true;
    listMedia({ folder })
      .then((page) => {
        if (active) setLoaded({ key, ...page });
      })
      .catch((cause: unknown) => {
        if (active) setLoaded({ key, items: [], total: 0, error: errorText(cause, "Không tải được thư viện ảnh.") });
      });
    return () => {
      active = false;
    };
  }, [folder, key]);

  const current = loaded.key === key;

  function changeFolder(next: MediaFolder) {
    setFolder(next);
    setSelected(null);
    setError("");
  }

  async function loadMore() {
    if (!current || !loaded.nextCursor) return;
    setBusy("more");
    try {
      const page = await listMedia({ folder, cursor: loaded.nextCursor });
      setLoaded((previous) =>
        previous.key === key
          ? { ...previous, items: [...previous.items, ...page.items], nextCursor: page.nextCursor }
          : previous,
      );
    } catch (cause) {
      setError(errorText(cause, "Không tải thêm được ảnh."));
    } finally {
      setBusy("");
    }
  }

  /** Tải lần lượt từng ảnh; trả về các ảnh tải thành công (ảnh cuối được chọn sẵn). */
  async function upload(files: File[]) {
    if (!files.length) return [];
    setBusy("upload");
    setError("");
    const uploaded: MediaItem[] = [];
    try {
      for (const file of files) uploaded.push(await uploadMedia(file));
    } catch (cause) {
      setError(errorText(cause, "Không tải được ảnh."));
    } finally {
      setBusy("");
    }
    if (uploaded.length) {
      if (folder === "" || folder === "library") {
        setLoaded((previous) => ({
          ...previous,
          items: [...[...uploaded].reverse(), ...previous.items],
          total: previous.total + uploaded.length,
        }));
      }
      setSelected(uploaded[uploaded.length - 1]);
    }
    return uploaded;
  }

  async function remove(item: MediaItem) {
    setBusy("delete");
    setError("");
    try {
      await deleteMedia(item.publicId);
      setLoaded((previous) => ({
        ...previous,
        items: previous.items.filter((entry) => entry.publicId !== item.publicId),
        total: Math.max(0, previous.total - 1),
      }));
      setSelected((value) => (value?.publicId === item.publicId ? null : value));
      return true;
    } catch (cause) {
      setError(errorText(cause, "Không xoá được ảnh."));
      return false;
    } finally {
      setBusy("");
    }
  }

  return {
    folder,
    changeFolder,
    items: current ? loaded.items : [],
    total: current ? loaded.total : 0,
    hasMore: current && Boolean(loaded.nextCursor),
    loading: !current,
    loadError: current ? loaded.error : undefined,
    reload: () => setReloadToken((value) => value + 1),
    loadMore,
    upload,
    remove,
    selected,
    select: setSelected,
    busy,
    error,
  };
}

export type MediaLibrary = ReturnType<typeof useMediaLibrary>;
