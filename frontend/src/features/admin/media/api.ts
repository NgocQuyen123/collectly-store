import { api, uploadFile } from "@/lib/api";
import type { MediaFolder, MediaItem, MediaPage } from "./types";

export function listMedia(params: { folder: MediaFolder; cursor?: string }) {
  const query = new URLSearchParams();
  if (params.folder) query.set("folder", params.folder);
  if (params.cursor) query.set("cursor", params.cursor);
  const search = query.toString();
  return api<MediaPage>(`/admin/media${search ? `?${search}` : ""}`);
}

/** Tải ảnh vào thư mục "Thư viện" trên Cloudinary. */
export const uploadMedia = (file: File) =>
  uploadFile<{ url: string; publicId: string }>("/admin/media", file, "Không tải được ảnh.").then(
    (result): MediaItem => ({ ...result, folder: "collectly-store/library", createdAt: new Date().toISOString() }),
  );

export const deleteMedia = (publicId: string) =>
  api<{ deleted: boolean }>(`/admin/media?publicId=${encodeURIComponent(publicId)}`, { method: "DELETE" });
